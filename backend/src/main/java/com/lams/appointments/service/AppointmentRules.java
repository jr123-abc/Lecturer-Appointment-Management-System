package com.lams.appointments.service;

import com.lams.appointments.model.AppointmentStatus;
import com.lams.appointments.model.Role;
import java.time.LocalTime;
import java.util.EnumSet;
import java.util.Set;

public final class AppointmentRules {

    private AppointmentRules() {
    }

    // Status workflow: PENDING -> APPROVED | REJECTED | CANCELLED ; APPROVED -> COMPLETED | CANCELLED
    public static Set<AppointmentStatus> allowedNext(AppointmentStatus from) {
        return switch (from) {
            case PENDING -> EnumSet.of(AppointmentStatus.APPROVED, AppointmentStatus.REJECTED, AppointmentStatus.CANCELLED);
            case APPROVED -> EnumSet.of(AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED);
            case REJECTED, CANCELLED, COMPLETED -> EnumSet.noneOf(AppointmentStatus.class);
        };
    }

    public static boolean isValidTransition(AppointmentStatus from, AppointmentStatus to) {
        return allowedNext(from).contains(to);
    }

    // Student: CANCELLED witharai. Lecturer/Admin: PENDING nathi anith status.
    public static boolean roleMaySet(Role role, AppointmentStatus target) {
        return switch (role) {
            case STUDENT -> target == AppointmentStatus.CANCELLED;
            case LECTURER, ADMIN -> target != AppointmentStatus.PENDING;
        };
    }

    // Reject / cancel kalama seats ayeth free wenawa
    public static boolean releasesSeats(AppointmentStatus target) {
        return target == AppointmentStatus.REJECTED || target == AppointmentStatus.CANCELLED;
    }

    // Eka dawasaka welawa dekak overlap wenawada? (09:00-09:20 saha 09:20-09:40 overlap wenne na)
    public static boolean overlaps(String dateA, String startA, String endA, String dateB, String startB, String endB) {
        if (!dateA.equals(dateB)) {
            return false;
        }
        LocalTime sa = LocalTime.parse(startA);
        LocalTime ea = LocalTime.parse(endA);
        LocalTime sb = LocalTime.parse(startB);
        LocalTime eb = LocalTime.parse(endB);
        return sa.isBefore(eb) && sb.isBefore(ea);
    }
}