package com.lams.appointments.config;

import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Appointment;
import com.lams.appointments.model.AppointmentStatus;
import com.lams.appointments.model.AvailabilitySlot;
import com.lams.appointments.model.Role;
import com.lams.appointments.repository.AppointmentRepository;
import com.lams.appointments.repository.SlotRepository;
import com.lams.appointments.repository.UserRepository;
import com.lams.appointments.service.NotificationService;
import com.lams.appointments.service.SequenceService;
import com.lams.appointments.service.TimeHelper;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

// app.seed.enabled=true nam, app eka start wenakota demo data hadanawa (lecturer@lams.lk kalin nathnam witharai).
// Slot dates "ada idan" ganna nisa hama welawema bookable.
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepo;
    private final SlotRepository slotRepo;
    private final AppointmentRepository appointmentRepo;
    private final NotificationService notifications;
    private final SequenceService sequences;
    private final PasswordEncoder encoder;
    private final TimeHelper time;
    private final boolean enabled;

    public DataSeeder(UserRepository userRepo, SlotRepository slotRepo, AppointmentRepository appointmentRepo,
                      NotificationService notifications, SequenceService sequences, PasswordEncoder encoder,
                      TimeHelper time, @Value("${app.seed.enabled:false}") boolean enabled) {
        this.userRepo = userRepo;
        this.slotRepo = slotRepo;
        this.appointmentRepo = appointmentRepo;
        this.notifications = notifications;
        this.sequences = sequences;
        this.encoder = encoder;
        this.time = time;
        this.enabled = enabled;
    }

    @Override
    public void run(String... args) {
        if (!enabled || userRepo.existsByEmail("lecturer@lams.lk")) {
            return;
        }
        String hash = encoder.encode("demo123");

        AppUser student = user("Amaya Perera", "student@lams.lk", Role.STUDENT, "Computer Science", null, null, hash);
        student.setStudentNumber("CS/2026/001");
        student.setStudyYear(2);
        userRepo.save(student);

        AppUser kasun = user("Dr. Kasun Silva", "lecturer@lams.lk", Role.LECTURER, "Computer Science",
                "Senior Lecturer", "Software Engineering and Web Development", hash);
        user("Nimali Fernando", "admin@lams.lk", Role.ADMIN, "Administration", null, null, hash);
        AppUser tharushi = user("Dr. Tharushi Jayawardena", "tharushi@lams.lk", Role.LECTURER, "Electronics",
                "Lecturer", "Embedded Systems and IoT", hash);
        AppUser nuwan = user("Mr. Nuwan Perera", "nuwan@lams.lk", Role.LECTURER, "Mathematics",
                "Lecturer", "Applied Mathematics and Statistics", hash);

        LocalDate today = time.today();
        AvailabilitySlot first = slot(kasun.getId(), today.plusDays(1), "09:00", "09:20", "Physical", "Room B204", 2, 1);
        slot(kasun.getId(), today.plusDays(1), "10:00", "10:20", "Online", "Meeting link provided after approval", 1, 0);
        slot(tharushi.getId(), today.plusDays(2), "13:00", "13:30", "Physical", "Electronics Lab", 3, 0);
        slot(nuwan.getId(), today.plusDays(3), "11:00", "11:20", "Online", "Online meeting", 1, 0);

        Appointment appointment = new Appointment();
        appointment.setId(sequences.next("appointments"));
        appointment.setSlotId(first.getId());
        appointment.setLecturerId(kasun.getId());
        appointment.setOrganizerId(student.getId());
        appointment.setOrganizerName(student.getName());
        appointment.setParticipants(new ArrayList<>(List.of(student.getId())));
        appointment.setType("Individual");
        appointment.setReason("Discuss assignment feedback");
        appointment.setStatus(AppointmentStatus.PENDING);
        appointment.setRequestedAt(Instant.now());
        appointmentRepo.insert(appointment);

        notifications.send(student.getId(), "Your appointment request #" + appointment.getId() + " has been submitted.");
        notifications.send(kasun.getId(), "New appointment request #" + appointment.getId() + " from " + student.getName() + ".");

        log.warn("Demo data created: student@lams.lk / lecturer@lams.lk / admin@lams.lk (password: demo123). "
                + "Set SEED_DEMO_DATA=false for real use.");
    }

    private AppUser user(String name, String email, Role role, String department, String title, String bio, String hash) {
        AppUser u = new AppUser();
        u.setId(sequences.next("users"));
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(hash);
        u.setRole(role);
        u.setDepartment(department);
        u.setTitle(title);
        u.setBio(bio);
        u.setActive(true);
        u.setEmailVerified(true);
        return userRepo.insert(u);
    }

    private AvailabilitySlot slot(Long lecturerId, LocalDate date, String start, String end, String mode,
                                  String location, int capacity, int booked) {
        AvailabilitySlot s = new AvailabilitySlot();
        s.setId(sequences.next("slots"));
        s.setLecturerId(lecturerId);
        s.setDate(date.toString());
        s.setStart(start);
        s.setEnd(end);
        s.setMode(mode);
        s.setLocation(location);
        s.setCapacity(capacity);
        s.setBooked(booked);
        s.setActive(true);
        return slotRepo.insert(s);
    }
}