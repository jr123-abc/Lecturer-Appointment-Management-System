package com.lams.appointments.controller;

import com.lams.appointments.dto.AddParticipantRequest;
import com.lams.appointments.dto.AppointmentResponse;
import com.lams.appointments.dto.BookingRequest;
import com.lams.appointments.dto.StatusUpdateRequest;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.service.AppointmentService;
import jakarta.validation.Valid;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    // Students witharai book karanna puluwan
    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<AppointmentResponse> book(@AuthenticationPrincipal AppUser me,
                                                    @Valid @RequestBody BookingRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(appointmentService.book(me, req));
    }

    // History: student = thamange (organizer/participant), lecturer = thamange slots, admin = okkoma. Optional ?status=PENDING
    @GetMapping("/my")
    public List<AppointmentResponse> history(@AuthenticationPrincipal AppUser me,
                                             @RequestParam(required = false) String status) {
        return appointmentService.history(me, status);
    }

    @GetMapping("/{id}")
    public AppointmentResponse getOne(@AuthenticationPrincipal AppUser me, @PathVariable Long id) {
        return appointmentService.getOne(me, id);
    }

    // React eke thiyena endpoint eka: cancel (student), approve/reject (lecturer)
    @PatchMapping("/{id}/status")
    public AppointmentResponse changeStatus(@AuthenticationPrincipal AppUser me, @PathVariable Long id,
                                            @Valid @RequestBody StatusUpdateRequest req) {
        return appointmentService.changeStatus(me, id, req);
    }

    @PostMapping("/{id}/participants")
    @PreAuthorize("hasRole('STUDENT')")
    public AppointmentResponse addParticipant(@AuthenticationPrincipal AppUser me, @PathVariable Long id,
                                              @Valid @RequestBody AddParticipantRequest req) {
        return appointmentService.addParticipant(me, id, req);
    }

    @DeleteMapping("/{id}/participants/{studentId}")
    @PreAuthorize("hasRole('STUDENT')")
    public AppointmentResponse removeParticipant(@AuthenticationPrincipal AppUser me, @PathVariable Long id,
                                                 @PathVariable Long studentId) {
        return appointmentService.removeParticipant(me, id, studentId);
    }
}