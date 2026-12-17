package com.lams.appointments.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

import com.lams.appointments.dto.AvailabilityOverrideRequest;
import com.lams.appointments.dto.RecurringAvailabilityRequest;
import com.lams.appointments.dto.TimeRangeRequest;
import com.lams.appointments.dto.WeeklyRangeRequest;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.AvailabilitySlot;
import com.lams.appointments.model.RecurringAvailability;
import com.lams.appointments.model.Role;
import com.lams.appointments.repository.AvailabilityOverrideRepository;
import com.lams.appointments.repository.RecurringAvailabilityRepository;
import com.lams.appointments.repository.SlotRepository;

class RecurringAvailabilityServiceTest {

    @Test
    void weeklyScheduleGeneratesSlotsOnlyWithinTheNinetyDayWindow() {
        Long lecturerId = 12L;
        RecurringAvailabilityRepository schedules = mock(RecurringAvailabilityRepository.class);
        AvailabilityOverrideRepository overrides = mock(AvailabilityOverrideRepository.class);
        SlotRepository slots = mock(SlotRepository.class);
        MongoTemplate mongo = mock(MongoTemplate.class);
        SequenceService sequences = sequences();
        TimeHelper time = new TimeHelper("Asia/Colombo");
        when(schedules.findByLecturerId(lecturerId)).thenReturn(Optional.empty());
        when(overrides.findByLecturerId(lecturerId)).thenReturn(List.of());
        when(slots.findByLecturerIdAndDateGreaterThanEqualAndDateLessThan(
                lecturerId, time.today().toString(), time.today().plusDays(90).toString()))
                .thenReturn(List.of());

        service(schedules, overrides, slots, mongo, sequences, time)
                .saveWeeklySchedule(lecturer(lecturerId), weeklyRequest(allDays()));

        ArgumentCaptor<AvailabilitySlot> created = ArgumentCaptor.forClass(AvailabilitySlot.class);
        verify(slots, org.mockito.Mockito.times(89)).insert(created.capture());
        assertTrue(created.getAllValues().stream().allMatch(AvailabilitySlot::isRecurring));
        assertEquals(time.today().plusDays(89).toString(),
                created.getAllValues().get(created.getAllValues().size() - 1).getDate());
    }

    @Test
    void weeklyDefaultsDoNotChangeAnIndividuallyCustomizedSlot() {
        Long lecturerId = 17L;
        TimeHelper time = new TimeHelper("Asia/Colombo");
        LocalDate slotDate = time.today().plusDays(1);
        RecurringAvailability schedule = schedule(lecturerId, List.of(
                new RecurringAvailability.WeeklyRange(slotDate.getDayOfWeek(), "09:00", "10:00")));
        schedule.setSlotMinutes(30);
        AvailabilitySlot customized = new AvailabilitySlot();
        customized.setId(88L);
        customized.setLecturerId(lecturerId);
        customized.setDate(slotDate.toString());
        customized.setStart("09:00");
        customized.setEnd("09:40");
        customized.setMode("Online");
        customized.setLocation("Virtual meeting");
        customized.setCapacity(4);
        customized.setRecurring(true);
        customized.setSettingsOverride(true);

        RecurringAvailabilityRepository schedules = mock(RecurringAvailabilityRepository.class);
        AvailabilityOverrideRepository overrides = mock(AvailabilityOverrideRepository.class);
        SlotRepository slots = mock(SlotRepository.class);
        MongoTemplate mongo = mock(MongoTemplate.class);
        when(schedules.findByLecturerId(lecturerId)).thenReturn(Optional.of(schedule));
        when(overrides.findByLecturerId(lecturerId)).thenReturn(List.of());
        when(slots.findByLecturerIdAndDateGreaterThanEqualAndDateLessThan(
                lecturerId, time.today().toString(), time.today().plusDays(90).toString()))
                .thenReturn(List.of(customized));

        RecurringAvailabilityRequest defaults = new RecurringAvailabilityRequest(
                List.of(new WeeklyRangeRequest(slotDate.getDayOfWeek(), "09:00", "10:00")),
                20, "Physical", "Room B204", 1);
        service(schedules, overrides, slots, mongo, sequences(), time)
                .saveWeeklySchedule(lecturer(lecturerId), defaults);

        assertEquals("Online", customized.getMode());
        assertEquals("Virtual meeting", customized.getLocation());
        assertEquals(4, customized.getCapacity());
        assertEquals("09:40", customized.getEnd());
        assertTrue(customized.isSettingsOverride());
        verify(mongo, never()).findAndModify(any(Query.class), any(Update.class),
                any(FindAndModifyOptions.class), eq(AvailabilitySlot.class));
    }

    @Test
    void unavailableOverrideSkipsOnlyItsDate() {
        Long lecturerId = 13L;
        TimeHelper time = new TimeHelper("Asia/Colombo");
        LocalDate today = time.today();
        LocalDate exceptionDate = today.plusDays(1);
        RecurringAvailability schedule = schedule(lecturerId, allDays());
        RecurringAvailabilityRepository schedules = mock(RecurringAvailabilityRepository.class);
        AvailabilityOverrideRepository overrides = mock(AvailabilityOverrideRepository.class);
        SlotRepository slots = mock(SlotRepository.class);
        when(schedules.findByLecturerId(lecturerId)).thenReturn(Optional.of(schedule));
        when(overrides.findByLecturerIdAndDate(lecturerId, exceptionDate.toString())).thenReturn(Optional.empty());
        when(overrides.findByLecturerId(lecturerId)).thenReturn(List.of());
        when(slots.findByLecturerIdAndDateGreaterThanEqualAndDateLessThan(
                lecturerId, today.toString(), today.plusDays(90).toString()))
                .thenReturn(List.of());

        RecurringAvailabilityService service = service(
                schedules, overrides, slots, mock(MongoTemplate.class), sequences(), time);
        service.saveOverride(lecturer(lecturerId), exceptionDate.toString(),
                new AvailabilityOverrideRequest("UNAVAILABLE", List.of()));

        ArgumentCaptor<AvailabilitySlot> created = ArgumentCaptor.forClass(AvailabilitySlot.class);
        verify(slots, org.mockito.Mockito.times(88)).insert(created.capture());
        assertTrue(created.getAllValues().stream()
                .noneMatch(slot -> slot.getDate().equals(exceptionDate.toString())));
        assertTrue(created.getAllValues().stream()
                .anyMatch(slot -> slot.getDate().equals(exceptionDate.plusDays(1).toString())));
    }

    @Test
    void addOverrideKeepsWeeklySlotsAndMarksAddedSlotsAsOneTime() {
        Long lecturerId = 16L;
        TimeHelper time = new TimeHelper("Asia/Colombo");
        LocalDate exceptionDate = time.today().plusDays(1);
        RecurringAvailability schedule = schedule(lecturerId, List.of(
                new RecurringAvailability.WeeklyRange(exceptionDate.getDayOfWeek(), "09:00", "10:00")));
        schedule.setSlotMinutes(30);
        RecurringAvailabilityRepository schedules = mock(RecurringAvailabilityRepository.class);
        AvailabilityOverrideRepository overrides = mock(AvailabilityOverrideRepository.class);
        SlotRepository slots = mock(SlotRepository.class);
        when(schedules.findByLecturerId(lecturerId)).thenReturn(Optional.of(schedule));
        when(overrides.findByLecturerIdAndDate(lecturerId, exceptionDate.toString())).thenReturn(Optional.empty());
        when(overrides.findByLecturerId(lecturerId)).thenReturn(List.of());
        when(slots.findByLecturerIdAndDateGreaterThanEqualAndDateLessThan(
                lecturerId, time.today().toString(), time.today().plusDays(90).toString()))
                .thenReturn(List.of());

        service(schedules, overrides, slots, mock(MongoTemplate.class), sequences(), time).saveOverride(
                lecturer(lecturerId), exceptionDate.toString(),
                new AvailabilityOverrideRequest("ADD", List.of(new TimeRangeRequest("13:00", "14:00"))));

        ArgumentCaptor<AvailabilitySlot> created = ArgumentCaptor.forClass(AvailabilitySlot.class);
        verify(slots, org.mockito.Mockito.atLeast(4)).insert(created.capture());
        List<AvailabilitySlot> onExceptionDate = created.getAllValues().stream()
                .filter(slot -> slot.getDate().equals(exceptionDate.toString()))
                .toList();
        assertEquals(4, onExceptionDate.size());
        assertEquals(2, onExceptionDate.stream().filter(AvailabilitySlot::isDateOverride).count());
        assertEquals(2, onExceptionDate.stream().filter(slot -> !slot.isDateOverride()).count());
    }

    @Test
    void unavailableOverrideCannotInvalidateABookedRecurringSlot() {
        Long lecturerId = 14L;
        TimeHelper time = new TimeHelper("Asia/Colombo");
        LocalDate exceptionDate = time.today().plusDays(1);
        RecurringAvailability schedule = schedule(lecturerId, allDays());
        AvailabilitySlot booked = new AvailabilitySlot();
        booked.setId(42L);
        booked.setLecturerId(lecturerId);
        booked.setDate(exceptionDate.toString());
        booked.setStart("00:00");
        booked.setEnd("04:00");
        booked.setMode("Physical");
        booked.setLocation("Room B204");
        booked.setCapacity(1);
        booked.setBooked(1);

        RecurringAvailabilityRepository schedules = mock(RecurringAvailabilityRepository.class);
        AvailabilityOverrideRepository overrides = mock(AvailabilityOverrideRepository.class);
        SlotRepository slots = mock(SlotRepository.class);
        MongoTemplate mongo = mock(MongoTemplate.class);
        when(schedules.findByLecturerId(lecturerId)).thenReturn(Optional.of(schedule));
        when(overrides.findByLecturerIdAndDate(lecturerId, exceptionDate.toString())).thenReturn(Optional.empty());
        when(overrides.findByLecturerId(lecturerId)).thenReturn(List.of());
        when(slots.findByLecturerIdAndDate(lecturerId, exceptionDate.toString())).thenReturn(List.of(booked));

        ApiException error = assertThrows(ApiException.class, () -> service(
                schedules, overrides, slots, mongo, sequences(), time).saveOverride(
                        lecturer(lecturerId), exceptionDate.toString(),
                        new AvailabilityOverrideRequest("UNAVAILABLE", List.of())));

        assertEquals(
                "You have existing appointments scheduled for this date. Please cancel all the existing appointments before marking this date as unavailable.",
                error.getMessage());
        verify(mongo, never()).findAndModify(any(Query.class), any(Update.class),
                any(FindAndModifyOptions.class), eq(AvailabilitySlot.class));
        verify(overrides, never()).save(any());
    }

    @Test
    void futureAddOverrideCannotOverlapTheWeeklyTemplate() {
        Long lecturerId = 15L;
        TimeHelper time = new TimeHelper("Asia/Colombo");
        LocalDate exceptionDate = time.today().plusDays(120);
        RecurringAvailabilityRepository schedules = mock(RecurringAvailabilityRepository.class);
        AvailabilityOverrideRepository overrides = mock(AvailabilityOverrideRepository.class);
        SlotRepository slots = mock(SlotRepository.class);
        when(schedules.findByLecturerId(lecturerId))
                .thenReturn(Optional.of(schedule(lecturerId, allDays())));
        when(overrides.findByLecturerIdAndDate(lecturerId, exceptionDate.toString()))
                .thenReturn(Optional.empty());
        when(overrides.findByLecturerId(lecturerId)).thenReturn(List.of());

        ApiException error = assertThrows(ApiException.class, () -> service(
                schedules, overrides, slots, mock(MongoTemplate.class), sequences(), time).saveOverride(
                        lecturer(lecturerId), exceptionDate.toString(),
                        new AvailabilityOverrideRequest("ADD", List.of(
                                new TimeRangeRequest("03:00", "05:00")))));

        assertTrue(error.getMessage().contains("cannot overlap"));
        verify(slots, never()).findByLecturerIdAndDateGreaterThanEqualAndDateLessThan(
                any(), anyString(), anyString());
        verify(overrides, never()).save(any());
    }

    private static RecurringAvailabilityService service(
            RecurringAvailabilityRepository schedules,
            AvailabilityOverrideRepository overrides,
            SlotRepository slots,
            MongoTemplate mongo,
            SequenceService sequences,
            TimeHelper time) {
        return new RecurringAvailabilityService(schedules, overrides, slots, mongo, sequences, time);
    }

    private static SequenceService sequences() {
        SequenceService sequences = mock(SequenceService.class);
        AtomicLong nextId = new AtomicLong();
        when(sequences.next(anyString())).thenAnswer(invocation -> nextId.incrementAndGet());
        return sequences;
    }

    private static AppUser lecturer(Long id) {
        AppUser lecturer = new AppUser();
        lecturer.setId(id);
        lecturer.setRole(Role.LECTURER);
        return lecturer;
    }

    private static RecurringAvailabilityRequest weeklyRequest(
            List<RecurringAvailability.WeeklyRange> ranges) {
        return new RecurringAvailabilityRequest(
                ranges.stream().map(range -> new WeeklyRangeRequest(
                        range.getDay(), range.getStart(), range.getEnd())).toList(),
                240, "Physical", "Room B204", 1);
    }

    private static RecurringAvailability schedule(Long lecturerId, List<RecurringAvailability.WeeklyRange> ranges) {
        RecurringAvailability schedule = new RecurringAvailability();
        schedule.setId(1L);
        schedule.setLecturerId(lecturerId);
        schedule.setWeeklyRanges(ranges);
        schedule.setSlotMinutes(240);
        schedule.setMode("Physical");
        schedule.setLocation("Room B204");
        schedule.setCapacity(1);
        return schedule;
    }

    private static List<RecurringAvailability.WeeklyRange> allDays() {
        List<RecurringAvailability.WeeklyRange> ranges = new ArrayList<>();
        for (DayOfWeek day : DayOfWeek.values()) {
            ranges.add(new RecurringAvailability.WeeklyRange(day, "00:00", "04:00"));
        }
        return ranges;
    }
}
