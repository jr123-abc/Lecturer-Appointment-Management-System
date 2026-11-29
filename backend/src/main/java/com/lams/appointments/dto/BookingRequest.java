package com.lams.appointments.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record BookingRequest(
        @NotNull Long slotId,
        @NotBlank @Pattern(regexp = "^(Individual|Group)$", message = "must be Individual or Group") String appointmentType,
        @NotBlank @Size(max = 500) String purpose) {
}