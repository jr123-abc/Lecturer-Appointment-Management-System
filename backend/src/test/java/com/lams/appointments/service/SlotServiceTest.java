package com.lams.appointments.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;

import com.lams.appointments.dto.SlotRequest;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.AvailabilitySlot;
import com.lams.appointments.model.Role;
import com.lams.appointments.repository.SlotRepository;

class SlotServiceTest {

    @Test
    void individualSettingsCanBeSavedAsARecurringSlotOverride() {
        Long lecturerId = 29L;
        Long slotId = 71L;
        TimeHelper time = new TimeHelper("Asia/Colombo");
        String date = time.today().plusDays(1).toString();
        AvailabilitySlot existing = new AvailabilitySlot();
        existing.setId(slotId);
        existing.setLecturerId(lecturerId);
        existing.setDate(date);
        existing.setStart("09:00");
        existing.setEnd("09:20");
        existing.setMode("Physical");
        existing.setLocation("Room B204");
        existing.setCapacity(1);
        existing.setRecurring(true);

        SlotRepository slots = mock(SlotRepository.class);
        when(slots.findById(slotId)).thenReturn(Optional.of(existing));
        when(slots.findByLecturerId(lecturerId)).thenReturn(List.of(existing));
        when(slots.save(any(AvailabilitySlot.class))).thenAnswer(invocation -> invocation.getArgument(0));
        RecurringAvailabilityService recurring = mock(RecurringAvailabilityService.class);
        SlotService service = new SlotService(
                slots, mock(MongoTemplate.class), time,
                mock(SequenceService.class), recurring);
        AppUser lecturer = new AppUser();
        lecturer.setId(lecturerId);
        lecturer.setRole(Role.LECTURER);

        AvailabilitySlot updated = service.update(lecturer, slotId,
                new SlotRequest(date, "09:00", "09:45", "Online", "Virtual meeting", 3));

        assertTrue(updated.isRecurring());
        assertTrue(updated.isSettingsOverride());
        assertEquals("09:45", updated.getEnd());
        assertEquals("Online", updated.getMode());
        assertEquals("Virtual meeting", updated.getLocation());
        assertEquals(3, updated.getCapacity());
        verify(recurring).assertSlotOverrideWithinAvailability(lecturerId, date, "09:00", "09:45");
        verify(recurring, never()).assertNoRecurringConflict(lecturerId, date, "09:00", "09:45");
    }
}
