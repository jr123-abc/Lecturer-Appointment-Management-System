package com.lams.appointments.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.HexFormat;

import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AuthToken;
import com.lams.appointments.model.TokenType;
import com.lams.appointments.repository.AuthTokenRepository;

// Email verification / password reset wala one-time tokens.
// Email ekata yanne raw token eka. Database eke store wenne SHA-256 hash eka witharai.
@Service
public class TokenService {

    private final AuthTokenRepository repo;
    private final SequenceService sequences;
    private final MongoTemplate mongo;
    private final SecureRandom random = new SecureRandom();

    public TokenService(AuthTokenRepository repo, SequenceService sequences, MongoTemplate mongo) {
        this.repo = repo;
        this.sequences = sequences;
        this.mongo = mongo;
    }

    public String issue(Long userId, TokenType type, Duration lifetime) {
        repo.deleteByUserIdAndType(userId, type);
        byte[] raw = new byte[32];
        random.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);

        AuthToken entry = new AuthToken();
        entry.setId(sequences.next("auth_tokens"));
        entry.setUserId(userId);
        entry.setType(type);
        entry.setTokenHash(hash(token));
        entry.setExpiresAt(Instant.now().plus(lifetime));
        repo.insert(entry);
        return token;
    }

    // Valid, use nokala, expire nowuna token eka atomic widiha "used" karanawa. Ekama token eka dekak use karanna be.
    public AuthToken consume(String token, TokenType type) {
        Query query = new Query(Criteria.where("tokenHash").is(hash(token))
                .and("type").is(type.name())
                .and("used").is(false)
                .and("expiresAt").gt(new Date()));
        AuthToken found = mongo.findAndModify(query, new Update().set("used", true),
                FindAndModifyOptions.options().returnNew(true), AuthToken.class);
        if (found == null) {
            throw ApiException.badRequest("This link is invalid or has expired. Please request a new one.");
        }
        return found;
    }

    private static String hash(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}