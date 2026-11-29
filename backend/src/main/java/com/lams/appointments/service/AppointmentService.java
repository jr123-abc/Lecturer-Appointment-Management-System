package com.lams.appointments.service;

import com.lams.appointments.dto.AddParticipantRequest;
import com.lams.appointments.dto.AppointmentResponse;
import com.lams.appointments.dto.BookingRequest;
import com.lams.appointments.dto.DtoMapper;
import com.lams.appointments.dto.StatusUpdateRequest;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Appointment;
import com.lams.appointments.model.AppointmentStatus;
import com.lams.appointments.model.AvailabilitySlot;
import com.lams.appointments.model.Role;
import com.lams.appointments.repository.AppointmentRepository;
import com.lams.appointments.repository.SlotRepository;
import com.lams.appointments.repository.UserRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

// Oyage kotasa: book, cancel, status rules, group participants, conflict checks.
// Member 3 meke same status endpoint eka use karala notes/attendance/completion add karanawa.
@Service
public class AppointmentService {

    private static final List<String> ACTIVE_STATUS_NAMES = List.of(
            AppointmentStatus.PENDING.name(), AppointmentStatus.APPROVED.name());

    private final AppointmentRepository appointmentRepo;
    private final SlotRepository slotRepo;
    private final UserRepository userRepo;
    private final SlotService slotService;
    private final SequenceService sequences;
    private final NotificationService notifications;
    private final AuditService audit;
    private final MongoTemplate mongo;
    private final TimeHelper time;
    private final DtoMapper mapper;

    public AppointmentService(AppointmentRepository appointmentRepo, SlotRepository slotRepo, UserRepository userRepo,
                              SlotService slotService, SequenceService sequences, NotificationService notifications,
                              AuditService audit, MongoTemplate mongo, TimeHelper time, DtoMapper mapper) {
        this.appointmentRepo = appointmentRepo;
        this.slotRepo = slotRepo;
        this.userRepo = userRepo;
        this.slotService = slotService;
        this.sequences = sequences;
        this.notifications = notifications;
        this.audit = audit;
        this.mongo = mongo;
        this.time = time;
        this.mapper = mapper;
    }

    // ------------------------------------------------------------------ create

    public AppointmentResponse book(AppUser student, BookingRequest req) {
        AvailabilitySlot slot = slotRepo.findById(req.slotId())
                .orElseThrow(() -> ApiException.notFound("Slot not found."));
        if (!slot.isActive() || !time.slotStart(slot.getDate(), slot.getStart()).isAfter(Instant.now())) {
            throw ApiException.conflict("This slot is no longer available.");
        }
        assertNoConflict(student.getId(), slot, true);

        // Mulinma seat eka gannawa (atomic, overbook wenne na). Appointment save wenne nathnam seat eka ayeth denawa.
        if (!slotService.reserveSeats(slot.getId(), 1)) {
            throw ApiException.conflict("This slot is full or no longer available.");
        }
        Appointment appointment = new Appointment();
        appointment.setId(sequences.next("appointments"));
        appointment.setSlotId(slot.getId());
        appointment.setLecturerId(slot.getLecturerId());
        appointment.setOrganizerId(student.getId());
        appointment.setOrganizerName(student.getName());
        appointment.setParticipants(new ArrayList<>(List.of(student.getId())));
        appointment.setType(req.appointmentType());
        appointment.setReason(req.purpose().trim());
        appointment.setStatus(AppointmentStatus.PENDING);
        appointment.setLecturerNote("");
        appointment.setRequestedAt(Instant.now());
        try {
            appointmentRepo.insert(appointment);
        } catch (RuntimeException e) {
            slotService.releaseSeats(slot.getId(), 1);
            throw e;
        }

        notifications.send(slot.getLecturerId(),
                "New appointment request #" + appointment.getId() + " from " + student.getName() + ".");
        notifications.send(student.getId(), "Your appointment request #" + appointment.getId() + " has been submitted.");
        audit.record(student, "APPOINTMENT_REQUESTED", "appointment=" + appointment.getId() + ", slot=" + slot.getId());
        return mapper.toAppointment(appointment);
    }

    // ------------------------------------------------------------------ read

    public List<AppointmentResponse> history(AppUser actor, String statusFilter) {
        AppointmentStatus filter = null;
        if (statusFilter != null && !statusFilter.isBlank()) {
            try {
                filter = AppointmentStatus.valueOf(statusFilter.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw ApiException.badRequest("Unknown status filter.");
            }
        }
        final AppointmentStatus wanted = filter;
        List<Appointment> list = switch (actor.getRole()) {
            case STUDENT -> appointmentRepo.findByParticipant(actor.getId());
            case LECTURER -> appointmentRepo.findByLecturerId(actor.getId());
            case ADMIN -> appointmentRepo.findAll();
        };
        return list.stream()
                .filter(a -> wanted == null || a.getStatus() == wanted)
                .sorted(Comparator.comparing(Appointment::getId).reversed())
                .map(mapper::toAppointment)
                .toList();
    }

    public AppointmentResponse getOne(AppUser actor, Long id) {
        Appointment appointment = find(id);
        requireAccess(actor, appointment);
        return mapper.toAppointment(appointment);
    }

    // ------------------------------------------------------------------ status changes (cancel / approve / reject / complete)

    public AppointmentResponse changeStatus(AppUser actor, Long id, StatusUpdateRequest req) {
        Appointment appointment = find(id);
        requireAccess(actor, appointment);

        AppointmentStatus target = req.status();
        if (!AppointmentRules.roleMaySet(actor.getRole(), target)) {
            throw ApiException.forbidden("Your role is not allowed to set this status.");
        }
        if (actor.getRole() == Role.STUDENT && !actor.getId().equals(appointment.getOrganizerId())) {
            throw ApiException.forbidden("Only the organizer can cancel this appointment. Participants can leave it instead.");
        }
        if (!AppointmentRules.isValidTransition(appointment.getStatus(), target)) {
            throw ApiException.conflict("Cannot change status from " + appointment.getStatus() + " to " + target + ".");
        }

        // Atomic: status eka "kiyapu agayatama" thiyenawanam witharai wenas wenawa. Student cancel karana welawema
        // lecturer approve kalath ekak witharai wada karanawa, seats dekak release wenne na.
        Query query = new Query(Criteria.where("_id").is(id).and("status").is(appointment.getStatus().name()));
        Update update = new Update().set("status", target.name()).set("decidedAt", new Date());
        String note = req.lecturerNote() == null ? "" : req.lecturerNote().trim();
        if (actor.getRole() != Role.STUDENT && !note.isEmpty()) {
            update.set("lecturerNote", note);
        }
        Appointment updated = mongo.findAndModify(query, update, FindAndModifyOptions.options().returnNew(true), Appointment.class);
        if (updated == null) {
            throw ApiException.conflict("This appointment was just changed by someone else. Please refresh and try again.");
        }

        if (AppointmentRules.releasesSeats(target)) {
            slotService.releaseSeats(updated.getSlotId(), updated.getParticipants().size());
        }

        if (actor.getRole() == Role.STUDENT) {
            notifications.send(updated.getLecturerId(),
                    updated.getOrganizerName() + " cancelled appointment #" + id + ".");
            for (Long participant : updated.getParticipants()) {
                if (!participant.equals(actor.getId())) {
                    notifications.send(participant, "Appointment #" + id + " was cancelled by the organizer.");
                }
            }
        } else {
            notifications.sendToAll(updated.getParticipants(), "Appointment #" + id + " status changed to " + target + ".");
            if (actor.getRole() == Role.ADMIN) {
                notifications.send(updated.getLecturerId(), "Appointment #" + id + " status was changed to " + target + " by an administrator.");
            }
        }
        audit.record(actor, "APPOINTMENT_" + target.name(), "appointment=" + id);
        return mapper.toAppointment(updated);
    }

    // ------------------------------------------------------------------ group participants

    public AppointmentResponse addParticipant(AppUser actor, Long id, AddParticipantRequest req) {
        Appointment appointment = find(id);
        requireAccess(actor, appointment);
        requireOrganizerOfGroup(actor, appointment, "Only the organizer can add participants.");
        if (!ACTIVE_STATUS_NAMES.contains(appointment.getStatus().name())) {
            throw ApiException.conflict("Participants can only be changed while the appointment is pending or approved.");
        }

        AppUser student = userRepo.findByEmail(Emails.normalize(req.email()))
                .filter(u -> u.getRole() == Role.STUDENT && u.isActive() && u.isEmailVerified())
                .orElseThrow(() -> ApiException.notFound("No active student found with that email."));
        if (appointment.getParticipants().contains(student.getId())) {
            throw ApiException.conflict("This student is already a participant.");
        }
        AvailabilitySlot slot = slotRepo.findById(appointment.getSlotId())
                .orElseThrow(() -> ApiException.notFound("Slot not found."));
        assertNoConflict(student.getId(), slot, false);

        if (!slotService.reserveSeats(slot.getId(), 1)) {
            throw ApiException.conflict("There are no free seats left in this slot.");
        }
        Query query = new Query(Criteria.where("_id").is(id)
                .and("status").in(ACTIVE_STATUS_NAMES)
                .and("participants").ne(student.getId()));
        Appointment updated = mongo.findAndModify(query, new Update().addToSet("participants", student.getId()),
                FindAndModifyOptions.options().returnNew(true), Appointment.class);
        if (updated == null) {
            slotService.releaseSeats(slot.getId(), 1);
            throw ApiException.conflict("The appointment changed while adding the participant. Please refresh and try again.");
        }

        notifications.send(student.getId(), actor.getName() + " added you to group appointment #" + id + ".");
        notifications.send(updated.getLecturerId(), student.getName() + " joined group appointment #" + id + ".");
        audit.record(actor, "PARTICIPANT_ADDED", "appointment=" + id + ", student=" + student.getId());
        return mapper.toAppointment(updated);
    }

    // Organizer: organizer nathi anith kenekwa ain karanna puluwan. Participant: thamanwa witharai ain karanna (leave) puluwan.
    public AppointmentResponse removeParticipant(AppUser actor, Long id, Long studentId) {
        Appointment appointment = find(id);
        requireAccess(actor, appointment);
        if (actor.getRole() != Role.STUDENT) {
            throw ApiException.forbidden("Only students manage group participants.");
        }
        boolean isOrganizer = actor.getId().equals(appointment.getOrganizerId());
        if (!isOrganizer && !actor.getId().equals(studentId)) {
            throw ApiException.forbidden("You can only remove yourself unless you are the organizer.");
        }
        if (studentId.equals(appointment.getOrganizerId())) {
            throw ApiException.badRequest("The organizer cannot be removed. Cancel the appointment instead.");
        }
        if (!"Group".equals(appointment.getType())) {
            throw ApiException.badRequest("Only Group appointments have participants.");
        }

        Query query = new Query(Criteria.where("_id").is(id)
                .and("status").in(ACTIVE_STATUS_NAMES)
                .and("participants").is(studentId));
        Appointment updated = mongo.findAndModify(query, new Update().pull("participants", studentId),
                FindAndModifyOptions.options().returnNew(true), Appointment.class);
        if (updated == null) {
            throw ApiException.conflict("That student is not a participant, or the appointment is no longer active.");
        }
        slotService.releaseSeats(updated.getSlotId(), 1);

        if (actor.getId().equals(studentId)) {
            notifications.send(updated.getOrganizerId(), actor.getName() + " left group appointment #" + id + ".");
        } else {
            notifications.send(studentId, "You were removed from group appointment #" + id + ".");
        }
        audit.record(actor, "PARTICIPANT_REMOVED", "appointment=" + id + ", student=" + studentId);
        return mapper.toAppointment(updated);
    }

    // ------------------------------------------------------------------ helpers

    private Appointment find(Long id) {
        return appointmentRepo.findById(id).orElseThrow(() -> ApiException.notFound("Appointment not found."));
    }

    // Sambandha nathi kenekta "forbidden" nemei "not found" denawa, ethakota ids probe karanna bari wenawa.
    private void requireAccess(AppUser actor, Appointment appointment) {
        boolean allowed = switch (actor.getRole()) {
            case ADMIN -> true;
            case LECTURER -> actor.getId().equals(appointment.getLecturerId());
            case STUDENT -> appointment.getParticipants().contains(actor.getId());
        };
        if (!allowed) {
            throw ApiException.notFound("Appointment not found.");
        }
    }

    private void requireOrganizerOfGroup(AppUser actor, Appointment appointment, String message) {
        if (actor.getRole() != Role.STUDENT || !actor.getId().equals(appointment.getOrganizerId())) {
            throw ApiException.forbidden(message);
        }
        if (!"Group".equals(appointment.getType())) {
            throw ApiException.badRequest("Participants can only be added to Group appointments.");
        }
    }

    // Ekama slot ekata dekak request karanna bae, ekama welawata overlap wena appointments dekak thiyenna bae.
    private void assertNoConflict(Long studentId, AvailabilitySlot slot, boolean self) {
        List<Appointment> active = appointmentRepo.findActiveByParticipant(studentId);
        if (active.isEmpty()) {
            return;
        }
        Map<Long, AvailabilitySlot> slotsById = new HashMap<>();
        slotRepo.findAllById(active.stream().map(Appointment::getSlotId).toList())
                .forEach(s -> slotsById.put(s.getId(), s));

        for (Appointment existing : active) {
            if (existing.getSlotId().equals(slot.getId())) {
                throw ApiException.conflict(self
                        ? "You already have an active request for this slot."
                        : "That student already has an active request for this slot.");
            }
            AvailabilitySlot other = slotsById.get(existing.getSlotId());
            if (other != null && AppointmentRules.overlaps(slot.getDate(), slot.getStart(), slot.getEnd(),
                    other.getDate(), other.getStart(), other.getEnd())) {
                throw ApiException.conflict(self
                        ? "You already have another appointment that overlaps this time."
                        : "That student already has another appointment that overlaps this time.");
            }
        }
    }
}