package com.lams.appointments.dto;

import com.lams.appointments.model.Role;

public record UserResponse(
        Long id, String name, String email, Role role, String department, String title,
        String studentNumber, Integer studyYear, String phone, boolean active, boolean emailVerified) {
}
