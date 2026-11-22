package com.lams.appointments.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// "role" field ekak nathi eka hithala: self-register karanna puluwan STUDENT witharai
public record RegisterRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Email @Size(max = 150) String email,
        @NotBlank
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$",
                message = "must be 8-72 characters and contain at least one letter and one digit")
        String password,
        @NotBlank @Size(max = 30) String studentNumber,
        @NotBlank @Size(max = 100) String department,
        @NotNull @Min(1) @Max(8) Integer studyYear,
        @Size(max = 20) String phone) {
}