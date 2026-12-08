package com.lams.appointments.model;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "availability_overrides")
@CompoundIndex(def = "{'lecturerId': 1, 'date': 1}", unique = true)
public class AvailabilityOverride {
    @Id
    private Long id;
    private Long lecturerId;
    private String date;
    private String type;
    private List<RecurringAvailability.TimeRange> ranges = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getLecturerId() { return lecturerId; }
    public void setLecturerId(Long lecturerId) { this.lecturerId = lecturerId; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public List<RecurringAvailability.TimeRange> getRanges() { return ranges; }
    public void setRanges(List<RecurringAvailability.TimeRange> ranges) { this.ranges = ranges; }
}
