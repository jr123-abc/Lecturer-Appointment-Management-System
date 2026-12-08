package com.lams.appointments.dto;

import java.time.DayOfWeek;
import java.util.List;

public record AvailabilityScheduleResponse(
        WeeklySchedule weekly,
        List<DateOverride> exceptions) {

    public record WeeklySchedule(
            List<WeeklyRange> weeklyRanges,
            int slotMinutes,
            String mode,
            String location,
            int capacity) {}

    public record WeeklyRange(DayOfWeek day, String start, String end) {}

    public record DateOverride(
            String date,
            String type,
            List<TimeRange> ranges) {}

    public record TimeRange(String start, String end) {}
}
