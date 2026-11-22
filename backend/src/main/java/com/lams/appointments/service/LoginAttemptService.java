package com.lams.appointments.service;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.lams.appointments.exception.ApiException;

// Brute-force protection: ekama email ekata 5 parak password waradi unoth minit 15k lock karanawa.
@Service
public class LoginAttemptService {

    private static final int MAX_FAILURES = 5;
    private static final Duration LOCK_TIME = Duration.ofMinutes(15);

    private record Entry(int failures, Instant lockedUntil) {
    }

    private final ConcurrentHashMap<String, Entry> entries = new ConcurrentHashMap<>();

    public void assertNotLocked(String key) {
        Entry entry = entries.get(key);
        if (entry != null && entry.lockedUntil() != null && entry.lockedUntil().isAfter(Instant.now())) {
            long minutes = Math.max(1, Duration.between(Instant.now(), entry.lockedUntil()).toMinutes() + 1);
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many failed sign-in attempts. Try again in " + minutes + " minute(s).");
        }
    }

    public void recordFailure(String key) {
        if (entries.size() > 10_000) {
            entries.clear();
        }
        entries.merge(key, new Entry(1, null), (old, ignored) -> {
            boolean lockExpired = old.lockedUntil() != null && old.lockedUntil().isBefore(Instant.now());
            int failures = lockExpired ? 1 : old.failures() + 1;
            return failures >= MAX_FAILURES ? new Entry(failures, Instant.now().plus(LOCK_TIME)) : new Entry(failures, null);
        });
    }

    public void recordSuccess(String key) {
        entries.remove(key);
    }
}