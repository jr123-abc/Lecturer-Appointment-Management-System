package com.lams.appointments.repository;

import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.lams.appointments.model.RecurringAvailability;

public interface RecurringAvailabilityRepository extends MongoRepository<RecurringAvailability, Long> {
    Optional<RecurringAvailability> findByLecturerId(Long lecturerId);
}
