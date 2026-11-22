package com.lams.appointments.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.lams.appointments.model.AvailabilitySlot;

public interface SlotRepository extends MongoRepository<AvailabilitySlot, Long> {
    List<AvailabilitySlot> findByLecturerId(Long lecturerId);
    List<AvailabilitySlot> findByLecturerIdAndActiveTrueAndDateGreaterThanEqual(Long lecturerId, String date);
    List<AvailabilitySlot> findByActiveTrueAndDateGreaterThanEqual(String date);
}