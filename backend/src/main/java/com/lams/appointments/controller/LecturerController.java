package com.lams.appointments.controller;

import com.lams.appointments.dto.LecturerResponse;
import com.lams.appointments.dto.SlotResponse;
import com.lams.appointments.service.LecturerService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/lecturers")
public class LecturerController {

    private final LecturerService lecturerService;

    public LecturerController(LecturerService lecturerService) {
        this.lecturerService = lecturerService;
    }

    @GetMapping
    public List<LecturerResponse> search(@RequestParam(required = false) String query,
                                         @RequestParam(required = false) String department) {
        return lecturerService.search(query, department);
    }

    @GetMapping("/{id}")
    public LecturerResponse get(@PathVariable Long id) {
        return lecturerService.get(id);
    }

    @GetMapping("/{id}/slots")
    public List<SlotResponse> slots(@PathVariable Long id) {
        return lecturerService.availableSlots(id);
    }
}