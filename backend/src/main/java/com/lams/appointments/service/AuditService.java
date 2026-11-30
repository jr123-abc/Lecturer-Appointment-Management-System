package com.lams.appointments.service;

import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.AuditLog;
import com.lams.appointments.repository.AuditLogRepository;

@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AuditLogRepository repo;
    private final SequenceService sequences;

    public AuditService(AuditLogRepository repo, SequenceService sequences) {
        this.repo = repo;
        this.sequences = sequences;
    }

    public void record(AppUser actor, String action, String details) {
        try {
            AuditLog entry = new AuditLog();
            entry.setId(sequences.next("audit_logs"));
            entry.setActorId(actor == null ? null : actor.getId());
            entry.setActorEmail(actor == null ? "system" : actor.getEmail());
            entry.setAction(action);
            entry.setDetails(details);
            entry.setCreatedAt(Instant.now());
            repo.insert(entry);
        } catch (RuntimeException e) {
            log.warn("Could not write audit log entry {}: {}", action, e.getMessage());
        }
    }
}