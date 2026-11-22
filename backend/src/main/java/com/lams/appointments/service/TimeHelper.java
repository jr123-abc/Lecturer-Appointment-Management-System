package com.lams.appointments.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class TimeHelper {

    private static final DateTimeFormatter DISPLAY = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final ZoneId zone;

    public TimeHelper(@Value("${app.timezone}") String timezone) {
        this.zone = ZoneId.of(timezone);
    }

    public LocalDate today() {
        return LocalDate.now(zone);
    }

    public Instant slotStart(String date, String start) {
        return LocalDate.parse(date).atTime(LocalTime.parse(start)).atZone(zone).toInstant();
    }

    public String format(Instant instant) {
        return instant == null ? null : DISPLAY.format(instant.atZone(zone));
    }
}