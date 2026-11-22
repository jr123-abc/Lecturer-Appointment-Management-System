package com.lams.appointments.repository;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.lams.appointments.model.AuditLog;

public interface AuditLogRepository extends MongoRepository<AuditLog, Long> {
}