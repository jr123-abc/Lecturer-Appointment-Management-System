package com.lams.appointments.repository;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.lams.appointments.model.AuthToken;
import com.lams.appointments.model.TokenType;

public interface AuthTokenRepository extends MongoRepository<AuthToken, Long> {
    void deleteByUserIdAndType(Long userId, TokenType type);
}