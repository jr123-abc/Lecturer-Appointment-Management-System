package com.lams.appointments.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

// date/start/end ISO strings widiha store karanawa ("2026-11-24", "09:00").
// ISO dates string widiha compare karanna puluwan, time-zone prashna na.
@Document(collection = "availability_slots")
@CompoundIndex(def = "{'lecturerId': 1, 'date': 1}")
public class AvailabilitySlot {
    @Id
    private Long id;
    private Long lecturerId;
    private String date;
    private String start;
    private String end;
    private String mode;           // Physical | Online
    private String location;
    private int capacity = 1;
    private int booked = 0;        // gannapu seats
    private boolean active = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getLecturerId() { return lecturerId; }
    public void setLecturerId(Long lecturerId) { this.lecturerId = lecturerId; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public String getStart() { return start; }
    public void setStart(String start) { this.start = start; }
    public String getEnd() { return end; }
    public void setEnd(String end) { this.end = end; }
    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }
    public int getBooked() { return booked; }
    public void setBooked(int booked) { this.booked = booked; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}