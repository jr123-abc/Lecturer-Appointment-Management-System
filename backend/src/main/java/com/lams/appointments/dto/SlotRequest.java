package com.lams.appointments.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SlotRequest(
        @NotBlank @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}") String date,
        @NotBlank @Pattern(regexp = "(?:[01]\\d|2[0-3]):[0-5]\\d") String start,
        @NotBlank @Pattern(regexp = "(?:[01]\\d|2[0-3]):[0-5]\\d") String end,
        @NotBlank @Pattern(regexp = "Physical|Online") String mode,
        @NotBlank @Size(max = 250) String location,
        @Min(1) @Max(20) int capacity) {
}
