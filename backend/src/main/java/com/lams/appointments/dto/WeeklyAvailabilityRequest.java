package com.lams.appointments.dto;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record WeeklyAvailabilityRequest(
        @NotNull LocalDate weekStart,
        @NotEmpty List<@NotNull DayOfWeek> days,
        @NotNull @Pattern(regexp = "(?:[01]\\d|2[0-3]):[0-5]\\d") String start,
        @NotNull @Pattern(regexp = "(?:[01]\\d|2[0-3]):[0-5]\\d") String end,
        @NotNull @Min(10) @Max(240) Integer slotMinutes,
        @NotNull @Pattern(regexp = "Physical|Online") String mode,
        @NotBlank @Size(max = 250) String location,
        @Min(1) @Max(20) int capacity) {
}
