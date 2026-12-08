package com.lams.appointments.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RecurringAvailabilityRequest(
        @NotNull @Size(max = 70) List<@Valid WeeklyRangeRequest> weeklyRanges,
        @Min(10) @Max(240) int slotMinutes,
        @NotNull @Pattern(regexp = "Physical|Online") String mode,
        @NotBlank @Size(max = 250) String location,
        @Min(1) @Max(20) int capacity) {
}
