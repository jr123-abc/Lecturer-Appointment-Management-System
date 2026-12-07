package com.lams.appointments.dto;

import com.lams.appointments.model.AppointmentStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record StatusUpdateRequest(
        @NotNull AppointmentStatus status,
        @Size(max = 500) String lecturerNote,
        @Size(max = 500) String cancellationReason) {
}