package com.lams.appointments.dto;

public record SlotResponse(
        Long id, Long lecturerId, String date, String start, String end,
        String mode, String location, int capacity, int booked, boolean active, boolean recurring,
        boolean dateOverride, boolean settingsOverride) {
}