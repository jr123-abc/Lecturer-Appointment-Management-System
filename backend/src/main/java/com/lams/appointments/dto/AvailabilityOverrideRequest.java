package com.lams.appointments.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AvailabilityOverrideRequest(
        @NotNull @Pattern(regexp = "UNAVAILABLE|REPLACE|ADD") String type,
        @NotNull @Size(max = 70) List<@Valid TimeRangeRequest> ranges) {
}
