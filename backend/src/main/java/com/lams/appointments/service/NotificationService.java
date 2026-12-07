package com.lams.appointments.service;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

import org.springframework.data.mongodb.core.MongoTemplate;
import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;

import com.lams.appointments.dto.DtoMapper;
import com.lams.appointments.dto.NotificationResponse;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Notification;
import com.lams.appointments.repository.NotificationRepository;
import com.lams.appointments.repository.UserRepository;

@Service
public class NotificationService {

    private final NotificationRepository repo;
    private final SequenceService sequences;
    private final MongoTemplate mongo;
    private final DtoMapper mapper;
    private final UserRepository users;
    private final MailService mail;
    private final String frontendUrl;

    public NotificationService(NotificationRepository repo, SequenceService sequences, MongoTemplate mongo,
                                DtoMapper mapper, UserRepository users, MailService mail,
                                @Value("${app.frontend-url}") String frontendUrl) {
        this.repo = repo;
        this.sequences = sequences;
        this.mongo = mongo;
        this.mapper = mapper;
        this.users = users;
        this.mail = mail;
        this.frontendUrl = frontendUrl.endsWith("/")
                ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
    }

    public void send(Long userId, String message) {
        Notification n = new Notification();
        n.setId(sequences.next("notifications"));
        n.setUserId(userId);
        n.setMessage(message);
        n.setCreatedAt(Instant.now());
        repo.insert(n);
        users.findById(userId).ifPresent(user -> mail.send(user.getEmail(), "CampusConnect appointment update",
                "Hello " + user.getName() + ",\n\n" + message + "\n\n"
                        + "Sign in to view the update: " + frontendUrl + "/login"));
    }

    public void sendToAll(Collection<Long> userIds, String message) {
        for (Long userId : userIds) {
            send(userId, message);
        }
    }

    public List<NotificationResponse> listFor(AppUser me) {
        return repo.findByUserIdOrderByIdAsc(me.getId()).stream().map(mapper::toNotification).toList();
    }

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