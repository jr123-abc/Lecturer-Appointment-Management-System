package com.lams.appointments.service;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

import com.lams.appointments.dto.DtoMapper;
import com.lams.appointments.dto.NotificationResponse;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Notification;
import com.lams.appointments.repository.NotificationRepository;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {

    private final NotificationRepository repo;
    private final SequenceService sequences;
    private final MongoTemplate mongo;
    private final DtoMapper mapper;

    public NotificationService(NotificationRepository repo, SequenceService sequences, MongoTemplate mongo, DtoMapper mapper) {
        this.repo = repo;
        this.sequences = sequences;
        this.mongo = mongo;
        this.mapper = mapper;
    }

    public void send(Long userId, String message) {
        Notification n = new Notification();
        n.setId(sequences.next("notifications"));
        n.setUserId(userId);
        n.setMessage(message);
        n.setCreatedAt(Instant.now());
        repo.insert(n);
    }

    public void sendToAll(Collection<Long> userIds, String message) {
        for (Long userId : userIds) {
            send(userId, message);
        }
    }

    public List<NotificationResponse> listFor(AppUser me) {
        return repo.findByUserIdOrderByIdAsc(me.getId()).stream().map(mapper::toNotification).toList();
    }

    // Ekama user ge notification witharai mark karanna puluwan. Wena kenekge nam "not found".
    public void markRead(AppUser me, Long id) {
        Notification n = repo.findById(id)
                .filter(x -> x.getUserId().equals(me.getId()))
                .orElseThrow(() -> ApiException.notFound("Notification not found."));
        if (!n.isRead()) {
            n.setRead(true);
            repo.save(n);
        }
    }

    public void markAllRead(AppUser me) {
        mongo.updateMulti(query(where("userId").is(me.getId()).and("read").is(false)),
                new Update().set("read", true), Notification.class);
    }
}