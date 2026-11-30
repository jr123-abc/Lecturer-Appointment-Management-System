package com.lams.appointments.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.lams.appointments.dto.OverviewResponse;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.service.DashboardService;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/overview")
    public OverviewResponse overview(@AuthenticationPrincipal AppUser me) {
        return dashboardService.overview(me);
    }
}