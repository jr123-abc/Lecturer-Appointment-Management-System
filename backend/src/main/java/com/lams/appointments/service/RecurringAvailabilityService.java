package com.lams.appointments.service;

import java.time.DateTimeException;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.lams.appointments.dto.AvailabilityOverrideRequest;
import com.lams.appointments.dto.AvailabilityScheduleResponse;
import com.lams.appointments.dto.RecurringAvailabilityRequest;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.AvailabilityOverride;
import com.lams.appointments.model.AvailabilitySlot;
import com.lams.appointments.model.RecurringAvailability;
import com.lams.appointments.model.Role;
import com.lams.appointments.repository.AvailabilityOverrideRepository;
import com.lams.appointments.repository.RecurringAvailabilityRepository;
import com.lams.appointments.repository.SlotRepository;

@Service
public class RecurringAvailabilityService {

    private static final int BOOKING_WINDOW_DAYS = 90;
    private static final String UNAVAILABLE = "UNAVAILABLE";
    private static final String REPLACE = "REPLACE";
    private static final String ADD = "ADD";

    private final RecurringAvailabilityRepository scheduleRepo;
    private final AvailabilityOverrideRepository overrideRepo;
    private final SlotRepository slotRepo;
    private final MongoTemplate mongo;
    private final SequenceService sequences;
    private final TimeHelper time;

    public RecurringAvailabilityService(RecurringAvailabilityRepository scheduleRepo,
                                        AvailabilityOverrideRepository overrideRepo,
                                        SlotRepository slotRepo, MongoTemplate mongo,
                                        SequenceService sequences, TimeHelper time) {
        this.scheduleRepo = scheduleRepo;
        this.overrideRepo = overrideRepo;
        this.slotRepo = slotRepo;
        this.mongo = mongo;
        this.sequences = sequences;
        this.time = time;
    }

    public AvailabilityScheduleResponse getSchedule(AppUser lecturer) {
        requireLecturer(lecturer);
        RecurringAvailability schedule = scheduleRepo.findByLecturerId(lecturer.getId()).orElse(null);
        List<AvailabilityOverride> overrides = overrideRepo
                .findByLecturerIdAndDateGreaterThanEqualOrderByDateAsc(lecturer.getId(), time.today().toString());
        if (schedule != null) {
            reconcile(lecturer.getId(), schedule, overrideRepo.findByLecturerId(lecturer.getId()));
        }
        return toResponse(schedule, overrides);
    }

    public AvailabilityScheduleResponse saveWeeklySchedule(AppUser lecturer, RecurringAvailabilityRequest request) {
        requireLecturer(lecturer);
        RecurringAvailability schedule = scheduleRepo.findByLecturerId(lecturer.getId())
                .orElseGet(() -> {
                    RecurringAvailability created = new RecurringAvailability();
                    created.setId(sequences.next("recurringAvailability"));
                    created.setLecturerId(lecturer.getId());
                    return created;
                });
        schedule.setWeeklyRanges(request.weeklyRanges().stream()
                .map(range -> new RecurringAvailability.WeeklyRange(
                        range.day(), range.start(), range.end()))
                .toList());
        schedule.setSlotMinutes(request.slotMinutes());
        schedule.setMode(request.mode());
        schedule.setLocation(request.location().trim());
        schedule.setCapacity(request.capacity());
        validateWeeklyRanges(schedule.getWeeklyRanges(), schedule.getSlotMinutes());

        List<AvailabilityOverride> overrides = overrideRepo.findByLecturerId(lecturer.getId());
        reconcile(lecturer.getId(), schedule, overrides);
        scheduleRepo.save(schedule);
        return toResponse(schedule, upcomingOverrides(overrides));
    }

    public AvailabilityScheduleResponse saveOverride(AppUser lecturer, String rawDate,
                                                      AvailabilityOverrideRequest request) {
        requireLecturer(lecturer);
        LocalDate date = parseDate(rawDate);
        if (date.isBefore(time.today())) {
            throw ApiException.badRequest("Availability overrides must be scheduled for today or later.");
        }
        RecurringAvailability schedule = scheduleRepo.findByLecturerId(lecturer.getId())
                .orElseThrow(() -> ApiException.badRequest("Save a weekly schedule before adding date changes."));
        String type = request.type().trim().toUpperCase();
        if (!Set.of(UNAVAILABLE, REPLACE, ADD).contains(type)) {
            throw ApiException.badRequest("Choose unavailable, replace, or add availability for this date.");
        }
        List<RecurringAvailability.TimeRange> ranges = request.ranges().stream()
                .map(range -> new RecurringAvailability.TimeRange(range.start(), range.end()))
                .toList();
        if (type.equals(UNAVAILABLE) && !ranges.isEmpty()) {
            throw ApiException.badRequest("An unavailable date cannot include time ranges.");
        }
        if (!type.equals(UNAVAILABLE) && ranges.isEmpty()) {
            throw ApiException.badRequest("Add at least one time range for this date change.");
        }
        validateTimeRanges(ranges);
        if (type.equals(UNAVAILABLE) && slotRepo.findByLecturerIdAndDate(lecturer.getId(), date.toString()).stream()
                .anyMatch(slot -> slot.getBooked() > 0)) {
            throw ApiException.conflict(
                    "You have existing appointments scheduled for this date. Please cancel all the existing appointments before marking this date as unavailable.");
        }

        AvailabilityOverride override = overrideRepo.findByLecturerIdAndDate(lecturer.getId(), date.toString())
                .orElseGet(() -> {
                    AvailabilityOverride created = new AvailabilityOverride();
                    created.setId(sequences.next("availabilityOverrides"));
                    created.setLecturerId(lecturer.getId());
                    created.setDate(date.toString());
                    return created;
                });
        override.setType(type);
        override.setRanges(ranges);

        List<AvailabilityOverride> overrides = new ArrayList<>(overrideRepo.findByLecturerId(lecturer.getId()));
        overrides.removeIf(existing -> existing.getDate().equals(date.toString()));
        overrides.add(override);
        reconcile(lecturer.getId(), schedule, overrides);
        overrideRepo.save(override);
        return toResponse(schedule, upcomingOverrides(overrides));
    }

    public AvailabilityScheduleResponse removeOverride(AppUser lecturer, String rawDate) {
        requireLecturer(lecturer);
        LocalDate date = parseDate(rawDate);
        AvailabilityOverride current = overrideRepo.findByLecturerIdAndDate(lecturer.getId(), date.toString())
                .orElseThrow(() -> ApiException.notFound("Date change not found."));
        RecurringAvailability schedule = scheduleRepo.findByLecturerId(lecturer.getId()).orElse(null);
        List<AvailabilityOverride> remaining = new ArrayList<>(overrideRepo.findByLecturerId(lecturer.getId()));
        remaining.removeIf(existing -> existing.getDate().equals(date.toString()));
        if (schedule != null) {
            reconcile(lecturer.getId(), schedule, remaining);
        }
        overrideRepo.delete(current);
        return toResponse(schedule, upcomingOverrides(remaining));
    }

    public void ensureUpcomingSlots() {
        for (RecurringAvailability schedule : scheduleRepo.findAll()) {
            List<AvailabilityOverride> overrides = overrideRepo.findByLecturerId(schedule.getLecturerId());
            reconcile(schedule.getLecturerId(), schedule, overrides);
        }
    }

    public void assertNoRecurringConflict(Long lecturerId, String date, String start, String end) {
        RecurringAvailability schedule = scheduleRepo.findByLecturerId(lecturerId).orElse(null);
        if (schedule == null) {
            return;
        }
        LocalDate slotDate = parseDate(date);
        List<AvailabilityOverride> overrides = overrideRepo.findByLecturerId(lecturerId);
        List<RecurringAvailability.TimeRange> ranges = rangesForDate(schedule, slotDate, overrides);
        for (RecurringAvailability.TimeRange range : ranges) {
            for (LocalTime generatedStart = LocalTime.parse(range.getStart());
                 !generatedStart.plusMinutes(schedule.getSlotMinutes()).isAfter(LocalTime.parse(range.getEnd()));
                 generatedStart = generatedStart.plusMinutes(schedule.getSlotMinutes())) {
                String generatedEnd = generatedStart.plusMinutes(schedule.getSlotMinutes()).toString();
                if (AppointmentRules.overlaps(date, start, end, date,
                        generatedStart.toString(), generatedEnd)) {
                    throw ApiException.conflict("This time overlaps the lecturer's recurring availability.");
                }
            }
        }
    }

    public void assertSlotOverrideWithinAvailability(Long lecturerId, String date, String start, String end) {
        RecurringAvailability schedule = scheduleRepo.findByLecturerId(lecturerId)
                .orElseThrow(() -> ApiException.badRequest("Save a weekly schedule before editing recurring slots."));
        LocalDate slotDate = parseDate(date);
        LocalTime slotStart = LocalTime.parse(start);
        LocalTime slotEnd = LocalTime.parse(end);
        List<RecurringAvailability.TimeRange> ranges = rangesForDate(
                schedule, slotDate, overrideRepo.findByLecturerId(lecturerId));
        boolean contained = ranges.stream().anyMatch(range ->
                !slotStart.isBefore(LocalTime.parse(range.getStart()))
                        && !slotEnd.isAfter(LocalTime.parse(range.getEnd())));
        if (!contained) {
            throw ApiException.badRequest("A customized slot must stay within its scheduled availability range.");
        }
    }

    private void reconcile(Long lecturerId, RecurringAvailability schedule, List<AvailabilityOverride> overrides) {
        LocalDate today = time.today();
        LocalDate windowEnd = today.plusDays(BOOKING_WINDOW_DAYS);
        for (AvailabilityOverride override : overrides) {
            LocalDate overrideDate = parseDate(override.getDate());
            if (!overrideDate.isBefore(today)) {
                rangesForDate(schedule, overrideDate, overrides);
            }
        }
        List<AvailabilitySlot> existing = slotRepo
                .findByLecturerIdAndDateGreaterThanEqualAndDateLessThan(
                        lecturerId, today.toString(), windowEnd.toString());
        List<AvailabilitySlot> futureExisting = existing.stream()
                .filter(slot -> time.slotStart(slot.getDate(), slot.getStart()).isAfter(Instant.now()))
                .toList();
        List<AvailabilitySlot> planned = new ArrayList<>(planSlots(lecturerId, schedule, overrides, today, windowEnd));
        List<AvailabilitySlot> customizedSlots = futureExisting.stream()
                .filter(slot -> slot.isRecurring() && slot.isActive() && slot.isSettingsOverride())
                .toList();
        planned.removeIf(candidate -> customizedSlots.stream()
                .noneMatch(slot -> slotKey(slot).equals(slotKey(candidate)))
                && customizedSlots.stream().anyMatch(slot -> slot.getDate().equals(candidate.getDate())
                        && AppointmentRules.overlaps(slot.getDate(), slot.getStart(), slot.getEnd(),
                                candidate.getDate(), candidate.getStart(), candidate.getEnd())));
        Map<String, AvailabilitySlot> plannedByKey = new HashMap<>();
        for (AvailabilitySlot slot : planned) {
            if (plannedByKey.put(slotKey(slot), slot) != null) {
                throw ApiException.conflict("The schedule contains overlapping time ranges.");
            }
        }

        for (AvailabilitySlot current : futureExisting) {
            if (!current.isRecurring() || current.getBooked() == 0) {
                continue;
            }
            AvailabilitySlot replacement = plannedByKey.get(slotKey(current));
            if (replacement == null
                    || (!current.isSettingsOverride() && !sameBookableConfiguration(current, replacement))) {
                throw ApiException.conflict(
                        "This change would affect a booked appointment. Cancel or move that appointment first.");
            }
        }
        for (AvailabilitySlot candidate : planned) {
            for (AvailabilitySlot current : futureExisting) {
                if (current.isRecurring() || (!current.isActive() && current.getBooked() == 0)) {
                    continue;
                }
                if (AppointmentRules.overlaps(candidate.getDate(), candidate.getStart(), candidate.getEnd(),
                        current.getDate(), current.getStart(), current.getEnd())) {
                    throw ApiException.conflict(
                            "This schedule overlaps an existing appointment slot. Remove or move that slot first.");
                }
            }
        }

        Map<String, List<AvailabilitySlot>> existingByKey = new HashMap<>();
        for (AvailabilitySlot slot : futureExisting) {
            if (slot.isRecurring()) {
                existingByKey.computeIfAbsent(slotKey(slot), key -> new ArrayList<>()).add(slot);
            }
        }
        Set<Long> retainedIds = new HashSet<>();
        Map<String, AvailabilitySlot> retainedByKey = new HashMap<>();
        for (AvailabilitySlot plannedSlot : planned) {
            List<AvailabilitySlot> matches = existingByKey.getOrDefault(slotKey(plannedSlot), List.of());
            long bookedMatches = matches.stream().filter(slot -> slot.getBooked() > 0).count();
            if (bookedMatches > 1) {
                throw ApiException.conflict(
                        "Multiple booked slots share the same recurring time. Resolve those appointments first.");
            }
            AvailabilitySlot retained = matches.stream()
                    .max(Comparator.comparingInt(AvailabilitySlot::getBooked))
                    .orElse(null);
            if (retained != null) {
                retainedByKey.put(slotKey(plannedSlot), retained);
                retainedIds.add(retained.getId());
            }
        }

        for (AvailabilitySlot current : futureExisting) {
            if (current.isRecurring() && current.getBooked() == 0
                    && current.isActive() && !retainedIds.contains(current.getId())) {
                deactivateUnbooked(current);
            }
        }

        for (AvailabilitySlot plannedSlot : planned) {
            List<AvailabilitySlot> matches = existingByKey.getOrDefault(slotKey(plannedSlot), List.of());
            AvailabilitySlot retained = retainedByKey.get(slotKey(plannedSlot));
            if (retained == null) {
                plannedSlot.setId(sequences.next("slots"));
                slotRepo.insert(plannedSlot);
                continue;
            }
            retainedIds.add(retained.getId());
            if (retained.isSettingsOverride()) {
                if (retained.getBooked() == 0
                        && (!retained.isActive() || retained.isDateOverride() != plannedSlot.isDateOverride())) {
                    updateSettingsOverrideState(retained, plannedSlot.isDateOverride());
                } else if (retained.isDateOverride() != plannedSlot.isDateOverride()) {
                    updateDateOverrideMarker(retained, plannedSlot.isDateOverride());
                }
            } else if (retained.getBooked() == 0 && !sameConfiguration(retained, plannedSlot)) {
                updateUnbooked(retained, plannedSlot, true);
            } else if (retained.getBooked() == 0 && !retained.isActive()) {
                updateUnbooked(retained, plannedSlot, true);
            } else if (retained.isDateOverride() != plannedSlot.isDateOverride()) {
                updateDateOverrideMarker(retained, plannedSlot.isDateOverride());
            }
            for (AvailabilitySlot duplicate : matches) {
                if (!duplicate.getId().equals(retained.getId())) {
                    deactivateUnbooked(duplicate);
                }
            }
        }
    }

    private List<AvailabilitySlot> planSlots(Long lecturerId, RecurringAvailability schedule,
                                             List<AvailabilityOverride> overrides,
                                             LocalDate firstDate, LocalDate endDateExclusive) {
        List<AvailabilitySlot> planned = new ArrayList<>();
        for (LocalDate date = firstDate; date.isBefore(endDateExclusive); date = date.plusDays(1)) {
            List<RecurringAvailability.TimeRange> ranges = rangesForDate(schedule, date, overrides);
            for (RecurringAvailability.TimeRange range : ranges) {
                LocalTime rangeStart = LocalTime.parse(range.getStart());
                LocalTime rangeEnd = LocalTime.parse(range.getEnd());
                for (LocalTime start = rangeStart;
                     !start.plusMinutes(schedule.getSlotMinutes()).isAfter(rangeEnd);
                     start = start.plusMinutes(schedule.getSlotMinutes())) {
                    String startText = start.toString();
                    String endText = start.plusMinutes(schedule.getSlotMinutes()).toString();
                    if (!time.slotStart(date.toString(), startText).isAfter(Instant.now())) {
                        continue;
                    }
                    AvailabilitySlot slot = new AvailabilitySlot();
                    slot.setLecturerId(lecturerId);
                    slot.setDate(date.toString());
                    slot.setStart(startText);
                    slot.setEnd(endText);
                    slot.setMode(schedule.getMode());
                    slot.setLocation(schedule.getLocation());
                    slot.setCapacity(schedule.getCapacity());
                    slot.setRecurring(true);
                    slot.setDateOverride(isDateOverrideSlot(schedule, overrides, date, start, start.plusMinutes(
                            schedule.getSlotMinutes())));
                    slot.setActive(true);
                    planned.add(slot);
                }
            }
        }
        return planned;
    }

    private boolean isDateOverrideSlot(RecurringAvailability schedule, List<AvailabilityOverride> overrides,
                                       LocalDate date, LocalTime start, LocalTime end) {
        AvailabilityOverride override = overrides.stream()
                .filter(candidate -> candidate.getDate().equals(date.toString()))
                .findFirst()
                .orElse(null);
        if (override == null || override.getType().equals(UNAVAILABLE)) {
            return false;
        }
        if (override.getType().equals(REPLACE)) {
            return true;
        }
        return schedule.getWeeklyRanges().stream()
                .filter(range -> range.getDay() == date.getDayOfWeek())
                .noneMatch(range -> !start.isBefore(LocalTime.parse(range.getStart()))
                        && !end.isAfter(LocalTime.parse(range.getEnd())));
    }

    private List<RecurringAvailability.TimeRange> rangesForDate(
            RecurringAvailability schedule, LocalDate date, List<AvailabilityOverride> overrides) {
        List<RecurringAvailability.TimeRange> weeklyRanges = schedule.getWeeklyRanges().stream()
                .filter(range -> range.getDay() == date.getDayOfWeek())
                .map(range -> new RecurringAvailability.TimeRange(range.getStart(), range.getEnd()))
                .toList();
        AvailabilityOverride override = overrides.stream()
                .filter(candidate -> candidate.getDate().equals(date.toString()))
                .findFirst()
                .orElse(null);
        if (override == null) {
            return weeklyRanges;
        }
        return switch (override.getType()) {
            case UNAVAILABLE -> {
                if (!override.getRanges().isEmpty()) {
                    throw ApiException.badRequest("An unavailable date cannot include time ranges.");
                }
                yield List.of();
            }
            case REPLACE -> {
                validateTimeRanges(override.getRanges());
                yield override.getRanges();
            }
            case ADD -> {
                List<RecurringAvailability.TimeRange> combined = new ArrayList<>(weeklyRanges);
                combined.addAll(override.getRanges());
                combined.sort(Comparator.comparing(range -> LocalTime.parse(range.getStart())));
                validateTimeRanges(combined);
                yield combined;
            }
            default -> throw ApiException.badRequest("Unknown availability override type.");
        };
    }

    private void validateWeeklyRanges(List<RecurringAvailability.WeeklyRange> ranges, int slotMinutes) {
        if (slotMinutes < 10 || slotMinutes > 240) {
            throw ApiException.badRequest("Appointment length must be between 10 and 240 minutes.");
        }
        Map<DayOfWeek, List<RecurringAvailability.TimeRange>> byDay = new HashMap<>();
        for (RecurringAvailability.WeeklyRange range : ranges) {
            if (range.getDay() == null) {
                throw ApiException.badRequest("Every weekly time range must include a day.");
            }
            byDay.computeIfAbsent(range.getDay(), day -> new ArrayList<>())
                    .add(new RecurringAvailability.TimeRange(range.getStart(), range.getEnd()));
        }
        byDay.values().forEach(this::validateTimeRanges);
    }

    private void validateTimeRanges(List<RecurringAvailability.TimeRange> ranges) {
        List<RecurringAvailability.TimeRange> sorted = new ArrayList<>(ranges);
        for (RecurringAvailability.TimeRange range : sorted) {
            try {
                LocalTime.parse(range.getStart());
                LocalTime.parse(range.getEnd());
            } catch (DateTimeException error) {
                throw ApiException.badRequest("Time ranges must use valid 24-hour times.");
            }
        }
        sorted.sort(Comparator.comparing(range -> LocalTime.parse(range.getStart())));
        LocalTime previousEnd = null;
        for (RecurringAvailability.TimeRange range : sorted) {
            LocalTime start = LocalTime.parse(range.getStart());
            LocalTime end = LocalTime.parse(range.getEnd());
            if (!end.isAfter(start)) {
                throw ApiException.badRequest("Each end time must be later than its start time.");
            }
            if (previousEnd != null && start.isBefore(previousEnd)) {
                throw ApiException.conflict("Time ranges for the same date cannot overlap.");
            }
            previousEnd = end;
        }
    }

    private void updateUnbooked(AvailabilitySlot existing, AvailabilitySlot planned, boolean active) {
        Query query = new Query(Criteria.where("_id").is(existing.getId()).and("booked").is(0));
        Update update = new Update()
                .set("lecturerId", planned.getLecturerId())
                .set("date", planned.getDate())
                .set("start", planned.getStart())
                .set("end", planned.getEnd())
                .set("mode", planned.getMode())
                .set("location", planned.getLocation())
                .set("capacity", planned.getCapacity())
                .set("recurring", true)
                .set("settingsOverride", false)
                .set("dateOverride", planned.isDateOverride())
                .set("active", active);
        AvailabilitySlot updated = mongo.findAndModify(query, update,
                FindAndModifyOptions.options().returnNew(true), AvailabilitySlot.class);
        if (updated == null) {
            throw ApiException.conflict(
                    "A booking was just made for this slot. Refresh the schedule before changing it.");
        }
        existing.setActive(active);
        existing.setMode(planned.getMode());
        existing.setLocation(planned.getLocation());
        existing.setCapacity(planned.getCapacity());
        existing.setSettingsOverride(false);
        existing.setDateOverride(planned.isDateOverride());
    }

    private void updateSettingsOverrideState(AvailabilitySlot existing, boolean dateOverride) {
        Query query = new Query(Criteria.where("_id").is(existing.getId()).and("booked").is(0));
        Update update = new Update().set("active", true).set("dateOverride", dateOverride);
        AvailabilitySlot updated = mongo.findAndModify(query, update,
                FindAndModifyOptions.options().returnNew(true), AvailabilitySlot.class);
        if (updated == null) {
            throw ApiException.conflict(
                    "A booking was just made for this slot. Refresh the schedule before changing it.");
        }
        existing.setActive(true);
        existing.setDateOverride(dateOverride);
    }

    private void deactivateUnbooked(AvailabilitySlot existing) {
        Query query = new Query(Criteria.where("_id").is(existing.getId()).and("booked").is(0));
        AvailabilitySlot updated = mongo.findAndModify(query, new Update().set("active", false),
                FindAndModifyOptions.options().returnNew(true), AvailabilitySlot.class);
        if (updated == null) {
            throw ApiException.conflict(
                    "A booking was just made for this slot. Refresh the schedule before changing it.");
        }
        existing.setActive(false);
    }

    private void updateDateOverrideMarker(AvailabilitySlot existing, boolean dateOverride) {
        Query query = new Query(Criteria.where("_id").is(existing.getId()));
        AvailabilitySlot updated = mongo.findAndModify(query, new Update().set("dateOverride", dateOverride),
                FindAndModifyOptions.options().returnNew(true), AvailabilitySlot.class);
        if (updated == null) {
            throw ApiException.conflict("A slot changed while updating its date-specific schedule marker.");
        }
        existing.setDateOverride(dateOverride);
    }

    private boolean sameConfiguration(AvailabilitySlot left, AvailabilitySlot right) {
        return sameBookableConfiguration(left, right)
                && left.isDateOverride() == right.isDateOverride();
    }

    private boolean sameBookableConfiguration(AvailabilitySlot left, AvailabilitySlot right) {
        return left.getDate().equals(right.getDate())
                && left.getStart().equals(right.getStart())
                && left.getEnd().equals(right.getEnd())
                && left.getMode().equals(right.getMode())
                && left.getLocation().equals(right.getLocation())
                && left.getCapacity() == right.getCapacity();
    }

    private String slotKey(AvailabilitySlot slot) {
        return slot.getDate() + "|" + slot.getStart();
    }

    private LocalDate parseDate(String rawDate) {
        try {
            return LocalDate.parse(rawDate);
        } catch (DateTimeException error) {
            throw ApiException.badRequest("Date must be a valid calendar date.");
        }
    }

    private List<AvailabilityOverride> upcomingOverrides(List<AvailabilityOverride> overrides) {
        String today = time.today().toString();
        return overrides.stream().filter(override -> override.getDate().compareTo(today) >= 0)
                .sorted(Comparator.comparing(AvailabilityOverride::getDate)).toList();
    }

    private AvailabilityScheduleResponse toResponse(RecurringAvailability schedule,
                                                     List<AvailabilityOverride> overrides) {
        AvailabilityScheduleResponse.WeeklySchedule weekly = schedule == null ? null
                : new AvailabilityScheduleResponse.WeeklySchedule(
                        schedule.getWeeklyRanges().stream()
                                .map(range -> new AvailabilityScheduleResponse.WeeklyRange(
                                        range.getDay(), range.getStart(), range.getEnd()))
                                .toList(),
                        schedule.getSlotMinutes(), schedule.getMode(), schedule.getLocation(), schedule.getCapacity());
        List<AvailabilityScheduleResponse.DateOverride> exceptions = overrides.stream()
                .map(override -> new AvailabilityScheduleResponse.DateOverride(
                        override.getDate(), override.getType(),
                        override.getRanges().stream()
                                .map(range -> new AvailabilityScheduleResponse.TimeRange(
                                        range.getStart(), range.getEnd()))
                                .toList()))
                .toList();
        return new AvailabilityScheduleResponse(weekly, exceptions);
    }

    private void requireLecturer(AppUser user) {
        if (user == null || user.getRole() != Role.LECTURER) {
            throw ApiException.forbidden("Only lecturers can manage availability.");
        }
    }
}
