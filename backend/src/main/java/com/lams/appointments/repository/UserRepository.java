package com.lams.appointments.repository;

import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Role;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface UserRepository extends MongoRepository<AppUser, Long> {
    Optional<AppUser> findByEmail(String email);
    boolean existsByEmail(String email);
    boolean existsByStudentNumber(String studentNumber);
    List<AppUser> findByRoleAndActiveTrue(Role role);
}