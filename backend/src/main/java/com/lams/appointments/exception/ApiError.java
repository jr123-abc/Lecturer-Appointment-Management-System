package com.lams.appointments.exception;

import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

public record ApiError(String timestamp, int status, String error, String message) {

    public static ApiError of(HttpStatusCode status, String message) {
        String reason = (status instanceof HttpStatus hs) ? hs.getReasonPhrase() : String.valueOf(status.value());
        return new ApiError(Instant.now().toString(), status.value(), reason, message);
    }

    // Security filter walata Jackson nathuwa JSON text eka hadanna (Jackson 2/3 prashna nathi wenna)
    public String toJson() {
        return "{\"timestamp\":\"" + escape(timestamp) + "\",\"status\":" + status
                + ",\"error\":\"" + escape(error) + "\",\"message\":\"" + escape(message) + "\"}";
    }

    private static String escape(String value) {
        if (value == null) {
            return "";
        }
        return value.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r");
    }
}