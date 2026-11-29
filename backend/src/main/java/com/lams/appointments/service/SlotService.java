package com.lams.appointments.service;

import com.lams.appointments.model.AvailabilitySlot;
import com.lams.appointments.repository.SlotRepository;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

// Member 3 ekka shared. Oyage kotasa: slots balanna + seat capacity (reserve/release).
@Service
public class SlotService {

    private static final int MAX_ATTEMPTS = 5;

    private final SlotRepository slotRepo;
    private final MongoTemplate mongo;
    private final TimeHelper time;

    public SlotService(SlotRepository slotRepo, MongoTemplate mongo, TimeHelper time) {
        this.slotRepo = slotRepo;
        this.mongo = mongo;
        this.time = time;
    }

    // Lecturer kenekge active, anagathe, seat ithuru slots
    public List<AvailabilitySlot> availableForLecturer(Long lecturerId) {
        Instant now = Instant.now();
        return slotRepo.findByLecturerIdAndActiveTrueAndDateGreaterThanEqual(lecturerId, time.today().toString())
                .stream()
                .filter(s -> s.getBooked() < s.getCapacity())
                .filter(s -> time.slotStart(s.getDate(), s.getStart()).isAfter(now))
                .sorted(Comparator.comparing(AvailabilitySlot::getDate).thenComparing(AvailabilitySlot::getStart))
                .toList();
    }

    // Seats gannawa, overbooking wenne na. Compare-and-swap: "booked" eka kiyapu agayatama thiyenawanam witharai update wenawa.
    public boolean reserveSeats(Long slotId, int seats) {
        for (int attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            AvailabilitySlot slot = slotRepo.findById(slotId).orElse(null);
            if (slot == null || !slot.isActive() || slot.getBooked() + seats > slot.getCapacity()) {
                return false;
            }
            Query query = new Query(Criteria.where("_id").is(slotId)
                    .and("active").is(true)
                    .and("booked").is(slot.getBooked()));
            AvailabilitySlot updated = mongo.findAndModify(query, new Update().inc("booked", seats),
                    FindAndModifyOptions.options().returnNew(true), AvailabilitySlot.class);
            if (updated != null) {
                return true;
            }
        }
        return false;
    }

    public void releaseSeats(Long slotId, int seats) {
        Query query = new Query(Criteria.where("_id").is(slotId).and("booked").gte(seats));
        mongo.updateFirst(query, new Update().inc("booked", -seats), AvailabilitySlot.class);
    }
}