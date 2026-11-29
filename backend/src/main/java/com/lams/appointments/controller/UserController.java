package com.lams.appointments.controller;

import com.lams.appointments.dto.ProfileUpdateRequest;
import com.lams.appointments.dto.UserResponse;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal AppUser me) {
        return userService.me(me);
    }

    @PatchMapping("/me")
    public UserResponse updateMe(@AuthenticationPrincipal AppUser me, @Valid @RequestBody ProfileUpdateRequest req) {
        return userService.updateMe(me, req);
    }
}