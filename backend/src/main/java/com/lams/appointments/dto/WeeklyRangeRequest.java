package com.lams.appointments.dto;

import java.time.DayOfWeek;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record WeeklyRangeRequest(
        @NotNull DayOfWeek day,
        @NotNull @Pattern(regexp = "(?:[01]\\d|2[0-3]):[0-5]\\d") String start,
        @NotNull @Pattern(regexp = "(?:[01]\\d|2[0-3]):[0-5]\\d") String end) {
}
