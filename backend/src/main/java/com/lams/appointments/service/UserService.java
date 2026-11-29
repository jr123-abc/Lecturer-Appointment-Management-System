package com.lams.appointments.service;

import com.lams.appointments.dto.DtoMapper;
import com.lams.appointments.dto.ProfileUpdateRequest;
import com.lams.appointments.dto.UserResponse;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Appointment;
import com.lams.appointments.repository.UserRepository;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

// Student: name + phone wenas karanna puluwan. Student number, year, department admin (Member 3) manage karanawa.
@Service
public class UserService {

    private final UserRepository userRepo;
    private final MongoTemplate mongo;
    private final DtoMapper mapper;

    public UserService(UserRepository userRepo, MongoTemplate mongo, DtoMapper mapper) {
        this.userRepo = userRepo;
        this.mongo = mongo;
        this.mapper = mapper;
    }

    public UserResponse me(AppUser me) {
        return mapper.toUser(me);
    }

    public UserResponse updateMe(AppUser me, ProfileUpdateRequest req) {
        AppUser user = userRepo.findById(me.getId()).orElseThrow(() -> ApiException.notFound("User not found."));
        String name = req.name().trim();
        user.setName(name);
        if (req.phone() != null) {
            user.setPhone(req.phone().trim());
        }
        userRepo.save(user);
        // Appointments wala organizerName eka copy ekak, eka sync karanawa
        mongo.updateMulti(new Query(Criteria.where("organizerId").is(user.getId())),
                new Update().set("organizerName", name), Appointment.class);
        return mapper.toUser(user);
    }
}