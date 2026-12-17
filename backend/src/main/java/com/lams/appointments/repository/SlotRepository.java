package com.lams.appointments.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import com.lams.appointments.model.AvailabilitySlot;

public interface SlotRepository extends MongoRepository<AvailabilitySlot, Long> {
    List<AvailabilitySlot> findByLecturerId(Long lecturerId);
    List<AvailabilitySlot> findByLecturerIdAndDate(Long lecturerId, String date);
    List<AvailabilitySlot> findByLecturerIdAndActiveTrueAndDateGreaterThanEqual(Long lecturerId, String date);
    List<AvailabilitySlot> findByActiveTrueAndDateGreaterThanEqual(String date);

    @Query("{ 'lecturerId': ?0, 'date': { $gte: ?1, $lt: ?2 } }")
    List<AvailabilitySlot> findByLecturerIdAndDateGreaterThanEqualAndDateLessThan(
            Long lecturerId, String startDate, String endDate);
}