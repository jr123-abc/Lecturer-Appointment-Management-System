package com.lams.appointments.service;

import com.lams.appointments.dto.DtoMapper;
import com.lams.appointments.dto.LecturerResponse;
import com.lams.appointments.dto.SlotResponse;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Role;
import com.lams.appointments.repository.UserRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;

@Service
public class LecturerService {

    private final UserRepository userRepo;
    private final SlotService slotService;
    private final DtoMapper mapper;

    public LecturerService(UserRepository userRepo, SlotService slotService, DtoMapper mapper) {
        this.userRepo = userRepo;
        this.slotService = slotService;
        this.mapper = mapper;
    }

    // Name or department walin search (case-insensitive). Optional department filter.
    public List<LecturerResponse> search(String query, String department) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        String dept = department == null ? "" : department.trim();
        return userRepo.findByRoleAndActiveTrue(Role.LECTURER).stream()
                .filter(l -> q.isEmpty() || contains(l.getName(), q) || contains(l.getDepartment(), q))
                .filter(l -> dept.isEmpty() || dept.equalsIgnoreCase("All") || dept.equalsIgnoreCase(l.getDepartment()))
                .sorted(Comparator.comparing(LecturerService::sortKey))
                .map(mapper::toLecturer)
                .toList();
    }

    public LecturerResponse get(Long id) {
        return mapper.toLecturer(findLecturer(id));
    }

    public List<SlotResponse> availableSlots(Long lecturerId) {
        findLecturer(lecturerId);
        return slotService.availableForLecturer(lecturerId).stream().map(mapper::toSlot).toList();
    }

    private AppUser findLecturer(Long id) {
        return userRepo.findById(id)
                .filter(u -> u.getRole() == Role.LECTURER && u.isActive())
                .orElseThrow(() -> ApiException.notFound("Lecturer not found."));
    }

    private static boolean contains(String value, String lowerCaseQuery) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(lowerCaseQuery);
    }

    private static String sortKey(AppUser u) {
        return u.getName() == null ? "" : u.getName().toLowerCase(Locale.ROOT);
    }
}