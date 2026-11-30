package com.lams.appointments.dto;

import java.util.List;

public record OverviewResponse(
        List<UserResponse> users,
        List<LecturerResponse> lecturers,
        List<SlotResponse> slots,
        List<AppointmentResponse> appointments,
        List<NotificationResponse> notifications,
        List<String> departments) {
}