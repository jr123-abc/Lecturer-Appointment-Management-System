package com.lams.appointments.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.lams.appointments.model.AvailabilityOverride;

public interface AvailabilityOverrideRepository extends MongoRepository<AvailabilityOverride, Long> {
    Optional<AvailabilityOverride> findByLecturerIdAndDate(Long lecturerId, String date);
    List<AvailabilityOverride> findByLecturerIdAndDateGreaterThanEqualOrderByDateAsc(Long lecturerId, String date);
    List<AvailabilityOverride> findByLecturerId(Long lecturerId);
}
