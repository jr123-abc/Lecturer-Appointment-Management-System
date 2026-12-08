package com.lams.appointments.model;

import java.time.DayOfWeek;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "recurring_availability")
@CompoundIndex(def = "{'lecturerId': 1}", unique = true)
public class RecurringAvailability {
    @Id
    private Long id;
    private Long lecturerId;
    private List<WeeklyRange> weeklyRanges = new ArrayList<>();
    private int slotMinutes = 20;
    private String mode = "Physical";
    private String location = "";
    private int capacity = 1;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getLecturerId() { return lecturerId; }
    public void setLecturerId(Long lecturerId) { this.lecturerId = lecturerId; }
    public List<WeeklyRange> getWeeklyRanges() { return weeklyRanges; }
    public void setWeeklyRanges(List<WeeklyRange> weeklyRanges) { this.weeklyRanges = weeklyRanges; }
    public int getSlotMinutes() { return slotMinutes; }
    public void setSlotMinutes(int slotMinutes) { this.slotMinutes = slotMinutes; }
    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }

    public static class WeeklyRange {
        private DayOfWeek day;
        private String start;
        private String end;

        public WeeklyRange() {}

        public WeeklyRange(DayOfWeek day, String start, String end) {
            this.day = day;
            this.start = start;
            this.end = end;
        }

        public DayOfWeek getDay() { return day; }
        public void setDay(DayOfWeek day) { this.day = day; }
        public String getStart() { return start; }
        public void setStart(String start) { this.start = start; }
        public String getEnd() { return end; }
        public void setEnd(String end) { this.end = end; }
    }

    public static class TimeRange {
        private String start;
        private String end;

        public TimeRange() {}

        public TimeRange(String start, String end) {
            this.start = start;
            this.end = end;
        }

        public String getStart() { return start; }
        public void setStart(String start) { this.start = start; }
        public String getEnd() { return end; }
        public void setEnd(String end) { this.end = end; }
    }
}
