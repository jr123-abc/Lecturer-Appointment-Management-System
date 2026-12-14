package com.lams.appointments.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import com.lams.appointments.model.AvailabilitySlot;

public interface SlotRepository extends MongoRepository<AvailabilitySlot, Long> {
    List<AvailabilitySlot> findByLecturerId(Long lecturerId);
    List<AvailabilitySlot> findByLecturerIdAndActiveTrueAndDateGreaterThanEqual(Long lecturerId, String date);
    List<AvailabilitySlot> findByActiveTrueAndDateGreaterThanEqual(String date);

    // 'date' field එකට >= සහ < දෙකම ඕන නිසා @Query එකෙන් අතින් ලියලා තියෙනවා
    @Query("{ 'lecturerId': ?0, 'date': { $gte: ?1, $lt: ?2 } }")
    List<AvailabilitySlot> findByLecturerIdAndDateGreaterThanEqualAndDateLessThan(
            Long lecturerId, String startDate, String endDate);
}