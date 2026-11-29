package com.lams.appointments.dto;

public record NotificationResponse(Long id, Long userId, String message, boolean read, String createdAt) {
}
