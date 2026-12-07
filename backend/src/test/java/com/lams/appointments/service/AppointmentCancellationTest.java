package com.lams.appointments.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;

import com.lams.appointments.dto.StatusUpdateRequest;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.Appointment;
import com.lams.appointments.model.AppointmentStatus;
import com.lams.appointments.model.Role;
import com.lams.appointments.repository.AppointmentRepository;

class AppointmentCancellationTest {

    @Test
    void studentCancellationRequiresAReason() {
        Long appointmentId = 42L;
        Long studentId = 7L;
        Appointment appointment = new Appointment();
        appointment.setId(appointmentId);
        appointment.setOrganizerId(studentId);
        appointment.setParticipants(List.of(studentId));
        appointment.setStatus(AppointmentStatus.PENDING);

        AppUser student = new AppUser();
        student.setId(studentId);
        student.setRole(Role.STUDENT);

        AppointmentRepository appointments = mock(AppointmentRepository.class);
        when(appointments.findById(appointmentId)).thenReturn(Optional.of(appointment));
        AppointmentService service = new AppointmentService(
                appointments, null, null, null, null, null, null, null, null, null);

        ApiException error = assertThrows(ApiException.class, () -> service.changeStatus(
                student,
                appointmentId,
                new StatusUpdateRequest(AppointmentStatus.CANCELLED, null, "   ")));

        assertEquals("A reason is required to cancel an appointment.", error.getMessage());
    }
}
