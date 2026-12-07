package com.lams.appointments.dto;

import java.util.List;

import com.lams.appointments.model.AppointmentStatus;

public record AppointmentResponse(
        Long id, Long slotId, Long lecturerId, Long studentId, Long organizerId, String organizerName,
        List<Long> participants, String type, String reason, AppointmentStatus status,
        String lecturerNote, String cancellationReason, String requestedAt, String decidedAt) {
}