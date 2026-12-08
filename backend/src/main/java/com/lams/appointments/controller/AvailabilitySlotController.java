package com.lams.appointments.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.lams.appointments.dto.AvailabilityOverrideRequest;
import com.lams.appointments.dto.AvailabilityScheduleResponse;
import com.lams.appointments.dto.DtoMapper;
import com.lams.appointments.dto.RecurringAvailabilityRequest;
import com.lams.appointments.dto.SlotRequest;
import com.lams.appointments.dto.SlotResponse;
import com.lams.appointments.dto.WeeklyAvailabilityRequest;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.service.RecurringAvailabilityService;
import com.lams.appointments.service.SlotService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/availability-slots")
@PreAuthorize("hasRole('LECTURER')")
public class AvailabilitySlotController {

    private final SlotService slots;
    private final RecurringAvailabilityService recurring;
    private final DtoMapper mapper;

    public AvailabilitySlotController(SlotService slots, RecurringAvailabilityService recurring, DtoMapper mapper) {
        this.slots = slots;
        this.recurring = recurring;
        this.mapper = mapper;
    }

    @GetMapping("/schedule")
    public AvailabilityScheduleResponse schedule(@AuthenticationPrincipal AppUser lecturer) {
        return recurring.getSchedule(lecturer);
    }

    @PutMapping("/weekly")
    public AvailabilityScheduleResponse saveWeekly(@AuthenticationPrincipal AppUser lecturer,
                                                    @Valid @RequestBody RecurringAvailabilityRequest request) {
        return recurring.saveWeeklySchedule(lecturer, request);
    }

    @PutMapping("/exceptions/{date}")
    public AvailabilityScheduleResponse saveOverride(@AuthenticationPrincipal AppUser lecturer,
                                                      @PathVariable String date,
                                                      @Valid @RequestBody AvailabilityOverrideRequest request) {
        return recurring.saveOverride(lecturer, date, request);
    }

    @DeleteMapping("/exceptions/{date}")
    public AvailabilityScheduleResponse removeOverride(@AuthenticationPrincipal AppUser lecturer,
                                                        @PathVariable String date) {
        return recurring.removeOverride(lecturer, date);
    }

    @PostMapping
    public ResponseEntity<SlotResponse> create(@AuthenticationPrincipal AppUser lecturer,
                                               @Valid @RequestBody SlotRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toSlot(slots.create(lecturer, request)));
    }

    @PostMapping("/week")
    public ResponseEntity<List<SlotResponse>> createWeek(@AuthenticationPrincipal AppUser lecturer,
                                                         @Valid @RequestBody WeeklyAvailabilityRequest request) {
        List<SlotResponse> created = slots.createWeek(lecturer, request).stream().map(mapper::toSlot).toList();
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}")
    public SlotResponse update(@AuthenticationPrincipal AppUser lecturer, @PathVariable Long id,
                               @Valid @RequestBody SlotRequest request) {
        return mapper.toSlot(slots.update(lecturer, id, request));
    }
}
