package com.lams.appointments.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import com.lams.appointments.model.Appointment;

public interface AppointmentRepository extends MongoRepository<Appointment, Long> {

    List<Appointment> findByLecturerId(Long lecturerId);

    
    @Query("{ 'participants': ?0 }")
    List<Appointment> findByParticipant(Long userId);

    @Query("{ 'participants': ?0, 'status': { $in: ['PENDING', 'APPROVED'] } }")
    List<Appointment> findActiveByParticipant(Long userId);
}