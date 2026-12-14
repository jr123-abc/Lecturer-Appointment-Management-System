package com.lams.appointments.dto;

import java.util.ArrayList;

import org.springframework.stereotype.Component;

import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Appointment;
import com.lams.appointments.model.AvailabilitySlot;
import com.lams.appointments.model.Notification;
import com.lams.appointments.service.TimeHelper;

// Entity -> response. Password hash wage deval API response ekata yanne na.
@Component
public class DtoMapper {

    private final TimeHelper time;

    public DtoMapper(TimeHelper time) {
        this.time = time;
    }

    public UserResponse toUser(AppUser u) {
        return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.getDepartment(), u.getTitle(),
                u.getStudentNumber(), u.getStudyYear(), u.getPhone(), u.isActive(), u.isEmailVerified());
    }

    public LecturerResponse toLecturer(AppUser u) {
        return new LecturerResponse(u.getId(), u.getName(), u.getTitle(), u.getDepartment(), u.getEmail(), u.getBio());
    }

    public SlotResponse toSlot(AvailabilitySlot s) {
        return new SlotResponse(s.getId(), s.getLecturerId(), s.getDate(), s.getStart(), s.getEnd(), s.getMode(),
                s.getLocation(), s.getCapacity(), s.getBooked(), s.isActive(), s.isRecurring(), s.isDateOverride(),
                s.isSettingsOverride());
    }

    public AppointmentResponse toAppointment(Appointment a) {
        return new AppointmentResponse(a.getId(), a.getSlotId(), a.getLecturerId(), a.getOrganizerId(),
                a.getOrganizerId(), a.getOrganizerName(), new ArrayList<>(a.getParticipants()), a.getType(),
                a.getReason(), a.getStatus(), a.getLecturerNote() == null ? "" : a.getLecturerNote(),
                a.getCancellationReason() == null ? "" : a.getCancellationReason(),
                time.format(a.getRequestedAt()), time.format(a.getDecidedAt()));
    }

    public NotificationResponse toNotification(Notification n) {
        return new NotificationResponse(n.getId(), n.getUserId(), n.getMessage(), n.isRead(), time.format(n.getCreatedAt()));
    }
}