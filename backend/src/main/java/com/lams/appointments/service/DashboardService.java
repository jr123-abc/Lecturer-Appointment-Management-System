package com.lams.appointments.service;

import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashSet;
import java.util.Set;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.lams.appointments.dto.AppointmentResponse;
import com.lams.appointments.dto.DtoMapper;
import com.lams.appointments.dto.LecturerResponse;
import com.lams.appointments.dto.NotificationResponse;
import com.lams.appointments.dto.OverviewResponse;
import com.lams.appointments.dto.SlotResponse;
import com.lams.appointments.dto.UserResponse;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Appointment;
import com.lams.appointments.model.AvailabilitySlot;
import com.lams.appointments.model.Role;
import com.lams.appointments.repository.AppointmentRepository;
import com.lams.appointments.repository.SlotRepository;
import com.lams.appointments.repository.UserRepository;


@Service
public class DashboardService {

    private final UserRepository userRepo;
    private final SlotRepository slotRepo;
    private final AppointmentRepository appointmentRepo;
    private final NotificationService notifications;
    private final TimeHelper time;
    private final DtoMapper mapper;
    private final RecurringAvailabilityService recurring;

    public DashboardService(UserRepository userRepo, SlotRepository slotRepo, AppointmentRepository appointmentRepo,
                            NotificationService notifications, TimeHelper time, DtoMapper mapper,
                            RecurringAvailabilityService recurring) {
        this.userRepo = userRepo;
        this.slotRepo = slotRepo;
        this.appointmentRepo = appointmentRepo;
        this.notifications = notifications;
        this.time = time;
        this.mapper = mapper;
        this.recurring = recurring;
    }

    public OverviewResponse overview(AppUser me) {
        recurring.ensureUpcomingSlots();
        List<Appointment> appointments;
        List<AvailabilitySlot> slots;
        List<UserResponse> users;

        if (me.getRole() == Role.STUDENT) {
            appointments = appointmentRepo.findByParticipant(me.getId());
            slots = slotsForStudent(appointments);
            users = List.of(mapper.toUser(me));
        } else if (me.getRole() == Role.LECTURER) {
            appointments = appointmentRepo.findByLecturerId(me.getId());
            slots = slotRepo.findByLecturerId(me.getId());
            Set<Long> participantIds = appointments.stream()
                    .flatMap(appointment -> appointment.getParticipants().stream())
                    .collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new));
            participantIds.add(me.getId());
            users = userRepo.findAllById(participantIds).stream()
                    .sorted(Comparator.comparing(AppUser::getId))
                    .map(mapper::toUser)
                    .toList();
        } else {
            appointments = appointmentRepo.findAll();
            slots = slotRepo.findAll();
            users = userRepo.findAll(Sort.by("id")).stream().map(mapper::toUser).toList();
        }

        List<AppUser> lecturerUsers = userRepo.findByRoleAndActiveTrue(Role.LECTURER);
        List<LecturerResponse> lecturers = lecturerUsers.stream().map(mapper::toLecturer).toList();
        List<String> departments = lecturerUsers.stream()
                .map(AppUser::getDepartment)
                .filter(d -> d != null && !d.isBlank())
                .distinct()
                .sorted()
                .toList();

        List<AppointmentResponse> appointmentDtos = appointments.stream()
                .sorted(Comparator.comparing(Appointment::getId))
                .map(mapper::toAppointment)
                .toList();
        List<SlotResponse> slotDtos = slots.stream()
                .sorted(Comparator.comparing(AvailabilitySlot::getDate).thenComparing(AvailabilitySlot::getStart))
                .map(mapper::toSlot)
                .toList();
        List<NotificationResponse> notificationDtos = notifications.listFor(me);

        return new OverviewResponse(users, lecturers, slotDtos, appointmentDtos, notificationDtos, departments);
    }

    
    private List<AvailabilitySlot> slotsForStudent(List<Appointment> myAppointments) {
        Instant now = Instant.now();
        Map<Long, AvailabilitySlot> byId = new LinkedHashMap<>();
        slotRepo.findByActiveTrueAndDateGreaterThanEqual(time.today().toString()).stream()
                .filter(s -> time.slotStart(s.getDate(), s.getStart()).isAfter(now))
                .forEach(s -> byId.put(s.getId(), s));
        slotRepo.findAllById(myAppointments.stream().map(Appointment::getSlotId).toList())
                .forEach(s -> byId.put(s.getId(), s));
        return List.copyOf(byId.values());
    }
}