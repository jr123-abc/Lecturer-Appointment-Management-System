package com.lams.appointments.service;

import java.time.Instant;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.lams.appointments.dto.SlotRequest;
import com.lams.appointments.dto.WeeklyAvailabilityRequest;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.AvailabilitySlot;
import com.lams.appointments.model.Role;
import com.lams.appointments.repository.SlotRepository;

@Service
public class SlotService {

    private static final int MAX_ATTEMPTS = 5;

    private final SlotRepository slotRepo;
    private final MongoTemplate mongo;
    private final TimeHelper time;
    private final SequenceService sequences;
    private final RecurringAvailabilityService recurring;

    public SlotService(SlotRepository slotRepo, MongoTemplate mongo, TimeHelper time, SequenceService sequences,
                       RecurringAvailabilityService recurring) {
        this.slotRepo = slotRepo;
        this.mongo = mongo;
        this.time = time;
        this.sequences = sequences;
        this.recurring = recurring;
    }

    public AvailabilitySlot create(AppUser lecturer, SlotRequest request) {
        requireLecturer(lecturer);
        AvailabilitySlot slot = fromRequest(lecturer.getId(), request);
        validateSlot(slot, null, slotRepo.findByLecturerId(lecturer.getId()));
        recurring.assertNoRecurringConflict(lecturer.getId(), slot.getDate(), slot.getStart(), slot.getEnd());
        slot.setId(sequences.next("slots"));
        return slotRepo.insert(slot);
    }

    public List<AvailabilitySlot> createWeek(AppUser lecturer, WeeklyAvailabilityRequest request) {
        requireLecturer(lecturer);
        if (request.weekStart().isBefore(time.today())) {
            throw ApiException.badRequest("The availability week must start today or later.");
        }

        LocalTime start = LocalTime.parse(request.start());
        LocalTime end = LocalTime.parse(request.end());
        if (!end.isAfter(start)) {
            throw ApiException.badRequest("End time must be later than start time.");
        }
        Set<java.time.DayOfWeek> days = new HashSet<>(request.days());
        List<AvailabilitySlot> existing = slotRepo.findByLecturerId(lecturer.getId());
        List<AvailabilitySlot> created = new ArrayList<>();

        for (int day = 0; day < 7; day++) {
            LocalDate date = request.weekStart().plusDays(day);
            if (!days.contains(date.getDayOfWeek())) {
                continue;
            }
            for (LocalTime slotStart = start;
                 !slotStart.plusMinutes(request.slotMinutes()).isAfter(end);
                 slotStart = slotStart.plusMinutes(request.slotMinutes())) {
                SlotRequest slotRequest = new SlotRequest(date.toString(), slotStart.toString(),
                        slotStart.plusMinutes(request.slotMinutes()).toString(), request.mode(),
                        request.location().trim(), request.capacity());
                AvailabilitySlot slot = fromRequest(lecturer.getId(), slotRequest);
                validateSlot(slot, null, existing);
                validateSlot(slot, null, created);
                recurring.assertNoRecurringConflict(
                        lecturer.getId(), slot.getDate(), slot.getStart(), slot.getEnd());
                created.add(slot);
            }
        }
        if (created.isEmpty()) {
            throw ApiException.badRequest("No appointment slots fit the selected week and time range.");
        }
        created.forEach(slot -> slot.setId(sequences.next("slots")));
        return slotRepo.saveAll(created);
    }

    public AvailabilitySlot update(AppUser lecturer, Long id, SlotRequest request) {
        requireLecturer(lecturer);
        AvailabilitySlot slot = slotRepo.findById(id)
                .filter(existing -> existing.getLecturerId().equals(lecturer.getId()))
                .orElseThrow(() -> ApiException.notFound("Availability slot not found."));
        if (slot.getBooked() > 0) {
            throw ApiException.conflict("A slot with existing bookings cannot be edited.");
        }
        AvailabilitySlot updated = fromRequest(lecturer.getId(), request);
        if (slot.isRecurring()
                && (!slot.getDate().equals(updated.getDate()) || !slot.getStart().equals(updated.getStart()))) {
            throw ApiException.badRequest("A recurring slot's date and start time cannot be changed individually.");
        }
        updated.setId(id);
        updated.setBooked(slot.getBooked());
        updated.setRecurring(slot.isRecurring());
        updated.setDateOverride(slot.isDateOverride());
        updated.setSettingsOverride(slot.isRecurring() || slot.isSettingsOverride());
        validateSlot(updated, id, slotRepo.findByLecturerId(lecturer.getId()));
        if (slot.isRecurring()) {
            recurring.assertSlotOverrideWithinAvailability(
                    lecturer.getId(), updated.getDate(), updated.getStart(), updated.getEnd());
        } else {
            recurring.assertNoRecurringConflict(
                    lecturer.getId(), updated.getDate(), updated.getStart(), updated.getEnd());
        }
        return slotRepo.save(updated);
    }

    public List<AvailabilitySlot> availableForLecturer(Long lecturerId) {
        Instant now = Instant.now();
        return slotRepo.findByLecturerIdAndActiveTrueAndDateGreaterThanEqual(lecturerId, time.today().toString())
                .stream()
                .filter(s -> s.getBooked() < s.getCapacity())
                .filter(s -> time.slotStart(s.getDate(), s.getStart()).isAfter(now))
                .sorted(Comparator.comparing(AvailabilitySlot::getDate).thenComparing(AvailabilitySlot::getStart))
                .toList();
    }

    public boolean reserveSeats(Long slotId, int seats) {
        for (int attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            AvailabilitySlot slot = slotRepo.findById(slotId).orElse(null);
            if (slot == null || !slot.isActive() || slot.getBooked() + seats > slot.getCapacity()) {
                return false;
            }
            Query query = new Query(Criteria.where("_id").is(slotId)
                    .and("active").is(true)
                    .and("booked").is(slot.getBooked()));
            AvailabilitySlot updated = mongo.findAndModify(query, new Update().inc("booked", seats),
                    FindAndModifyOptions.options().returnNew(true), AvailabilitySlot.class);
            if (updated != null) {
                return true;
            }
        }
        return false;
    }

    public void releaseSeats(Long slotId, int seats) {
        Query query = new Query(Criteria.where("_id").is(slotId).and("booked").gte(seats));
        mongo.updateFirst(query, new Update().inc("booked", -seats), AvailabilitySlot.class);
    }

    private AvailabilitySlot fromRequest(Long lecturerId, SlotRequest request) {
        AvailabilitySlot slot = new AvailabilitySlot();
        slot.setLecturerId(lecturerId);
        slot.setDate(request.date());
        slot.setStart(request.start());
        slot.setEnd(request.end());
        slot.setMode(request.mode());
        slot.setLocation(request.location().trim());
        slot.setCapacity(request.capacity());
        slot.setActive(true);
        return slot;
    }

    private void validateSlot(AvailabilitySlot candidate, Long excludedId, List<AvailabilitySlot> existing) {
        LocalDate date;
        LocalTime start;
        LocalTime end;
        try {
            date = LocalDate.parse(candidate.getDate());
            start = LocalTime.parse(candidate.getStart());
            end = LocalTime.parse(candidate.getEnd());
        } catch (DateTimeException e) {
            throw ApiException.badRequest("Date and times must be valid.");
        }
        if (date.isBefore(time.today()) || !time.slotStart(candidate.getDate(), candidate.getStart()).isAfter(Instant.now())) {
            throw ApiException.badRequest("Availability must be scheduled for a future time.");
        }
        if (!end.isAfter(start)) {
            throw ApiException.badRequest("End time must be later than start time.");
        }
        for (AvailabilitySlot slot : existing) {
            if (slot.isActive() && !(excludedId != null && excludedId.equals(slot.getId()))
                    && AppointmentRules.overlaps(candidate.getDate(), candidate.getStart(), candidate.getEnd(),
                    slot.getDate(), slot.getStart(), slot.getEnd())) {
                throw ApiException.conflict("This availability overlaps an existing slot.");
            }
        }
    }

    private void requireLecturer(AppUser user) {
        if (user.getRole() != Role.LECTURER) {
            throw ApiException.forbidden("Only lecturers can manage availability.");
        }
    }
}