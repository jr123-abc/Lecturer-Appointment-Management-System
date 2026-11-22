package com.lams.appointments.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import com.lams.appointments.model.Appointment;

public interface AppointmentRepository extends MongoRepository<Appointment, Long> {

    List<Appointment> findByLecturerId(Long lecturerId);

    // student participant ho organizer ho inna okkoma appointments
    @Query("{ 'participants': ?0 }")
    List<Appointment> findByParticipant(Long userId);

    // PENDING/APPROVED witharai: duplicate saha time-conflict check walata
    @Query("{ 'participants': ?0, 'status': { $in: ['PENDING', 'APPROVED'] } }")
    List<Appointment> findActiveByParticipant(Long userId);
}