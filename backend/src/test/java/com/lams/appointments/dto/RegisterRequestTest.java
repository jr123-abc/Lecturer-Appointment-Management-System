package com.lams.appointments.dto;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;

class RegisterRequestTest {

    @Test
    void studyYearMustBeBetweenOneAndFour() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();

            assertTrue(validator.validate(request(1)).isEmpty());
            assertTrue(validator.validate(request(4)).isEmpty());
            assertFalse(validator.validate(request(0)).isEmpty());
            assertFalse(validator.validate(request(5)).isEmpty());
        }
    }

    private RegisterRequest request(Integer studyYear) {
        return new RegisterRequest(
                "Student",
                "student@example.edu",
                "password1",
                "Computer Science",
                "STUDENT",
                "S001",
                studyYear,
                null,
                null,
                null);
    }
}
