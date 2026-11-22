package com.lams.appointments.exception;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

public record ApiError(String timestamp, int status, String error, String message) {
    public static ApiError of(HttpStatusCode status, String message) {
        String reason = (status instanceof HttpStatus hs) ? hs.getReasonPhrase() : String.valueOf(status.value());
        return new ApiError(Instant.now().toString(), status.value(), reason, message);
    }
}