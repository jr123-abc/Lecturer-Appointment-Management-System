package com.lams.appointments.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.lams.appointments.model.Notification;

public interface NotificationRepository extends MongoRepository<Notification, Long> {
    List<Notification> findByUserIdOrderByIdAsc(Long userId);
}