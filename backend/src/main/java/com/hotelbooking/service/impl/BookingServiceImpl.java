package com.hotelbooking.service.impl;

import com.hotelbooking.dto.BookingResponse;
import com.hotelbooking.dto.CreateBookingRequest;
import com.hotelbooking.entity.Booking;
import com.hotelbooking.entity.BookingStatus;
import com.hotelbooking.entity.Role;
import com.hotelbooking.entity.Room;
import com.hotelbooking.entity.User;
import com.hotelbooking.exception.BookingConflictException;
import com.hotelbooking.exception.InvalidBookingException;
import com.hotelbooking.exception.ResourceNotFoundException;
import com.hotelbooking.exception.UnauthorizedException;
import com.hotelbooking.repository.BookingRepository;
import com.hotelbooking.repository.RoomRepository;
import com.hotelbooking.repository.UserRepository;
import com.hotelbooking.service.BookingService;
import com.hotelbooking.util.DtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BookingServiceImpl implements BookingService {

    private static final List<BookingStatus> BLOCKING_STATUSES =
            List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED);

    private static final String REFERENCE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public BookingResponse createBooking(CreateBookingRequest request, String userEmail) {
        User user = findUser(userEmail);

        // Pessimistic row lock serializes concurrent reservations for the same room.
        Room room = roomRepository.findByIdForUpdate(request.getRoomId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Room not found with id: " + request.getRoomId()));

        if (request.getHotelId() != null && !request.getHotelId().equals(room.getHotel().getId())) {
            throw new InvalidBookingException("The selected room does not belong to the specified hotel");
        }

        validateStayDates(request.getCheckInDate(), request.getCheckOutDate());

        int numberOfGuests = request.resolveNumberOfGuests();
        if (numberOfGuests <= 0) {
            throw new InvalidBookingException("Number of guests is required and must be positive");
        }
        if (numberOfGuests > room.getCapacity()) {
            throw new InvalidBookingException(
                    "Selected room accommodates a maximum of " + room.getCapacity() + " guests");
        }
        if (!Boolean.TRUE.equals(room.getAvailable())) {
            throw new BookingConflictException("Room is not available for booking");
        }

        long conflicts = bookingRepository.countOverlappingBookings(
                room.getId(),
                request.getCheckInDate(),
                request.getCheckOutDate(),
                BLOCKING_STATUSES
        );
        if (conflicts > 0) {
            throw new BookingConflictException(
                    "Room is not available for the selected dates");
        }

        int nights = Math.toIntExact(
                ChronoUnit.DAYS.between(request.getCheckInDate(), request.getCheckOutDate()));
        BigDecimal totalAmount = room.getPricePerNight()
                .multiply(BigDecimal.valueOf(nights))
                .setScale(2, RoundingMode.HALF_UP);

        Booking booking = Booking.builder()
                .bookingReference(generateBookingReference())
                .user(user)
                .room(room)
                .checkInDate(request.getCheckInDate())
                .checkOutDate(request.getCheckOutDate())
                .numberOfGuests(numberOfGuests)
                .numberOfNights(nights)
                .totalAmount(totalAmount)
                .status(BookingStatus.PENDING)
                .specialRequests(request.getSpecialRequests())
                .build();

        return DtoMapper.toBookingResponse(bookingRepository.save(booking));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(String userEmail) {
        User user = findUser(userEmail);
        return bookingRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(DtoMapper::toBookingResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public BookingResponse getBookingById(Long id, String userEmail) {
        User user = findUser(userEmail);
        Booking booking = findDetailedBooking(id);

        if (user.getRole() != Role.ADMIN
                && !booking.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("You are not allowed to access this booking");
        }

        return DtoMapper.toBookingResponse(booking);
    }

    @Override
    @Transactional
    public BookingResponse cancelMyBooking(Long id, String userEmail) {
        User user = findUser(userEmail);
        Booking booking = findDetailedBooking(id);

        if (user.getRole() != Role.ADMIN
                && !booking.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("You are not allowed to cancel this booking");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new InvalidBookingException("Booking is already cancelled");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        return DtoMapper.toBookingResponse(bookingRepository.save(booking));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponse> getAllBookings() {
        return bookingRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(DtoMapper::toBookingResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public BookingResponse getBookingByIdForAdmin(Long id) {
        return DtoMapper.toBookingResponse(findDetailedBooking(id));
    }

    @Override
    @Transactional
    public BookingResponse confirmBooking(Long id) {
        Booking booking = findDetailedBooking(id);

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new InvalidBookingException("Cancelled bookings cannot be confirmed");
        }
        if (booking.getStatus() == BookingStatus.CONFIRMED) {
            return DtoMapper.toBookingResponse(booking);
        }

        // Revalidate availability (excluding this booking) while holding the room lock.
        Room room = roomRepository.findByIdForUpdate(booking.getRoom().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        if (!Boolean.TRUE.equals(room.getAvailable())) {
            throw new BookingConflictException("Room is no longer available for booking");
        }

        long conflicts = bookingRepository.countOverlappingBookingsExcluding(
                room.getId(),
                booking.getCheckInDate(),
                booking.getCheckOutDate(),
                BLOCKING_STATUSES,
                booking.getId()
        );
        if (conflicts > 0) {
            throw new BookingConflictException(
                    "Room is no longer available for the selected dates");
        }

        booking.setStatus(BookingStatus.CONFIRMED);
        return DtoMapper.toBookingResponse(bookingRepository.save(booking));
    }

    @Override
    @Transactional
    public BookingResponse cancelBookingByAdmin(Long id) {
        Booking booking = findDetailedBooking(id);

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new InvalidBookingException("Booking is already cancelled");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        return DtoMapper.toBookingResponse(bookingRepository.save(booking));
    }

    private Booking findDetailedBooking(Long id) {
        return bookingRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("User account was not found"));
    }

    private void validateStayDates(LocalDate checkIn, LocalDate checkOut) {
        if (checkIn == null || checkOut == null) {
            throw new InvalidBookingException("Both check-in and check-out dates are required");
        }
        if (checkIn.isBefore(LocalDate.now())) {
            throw new InvalidBookingException("Check-in date cannot be in the past");
        }
        if (!checkOut.isAfter(checkIn)) {
            throw new InvalidBookingException("Check-out date must be after check-in date");
        }
    }

    private String generateBookingReference() {
        for (int attempt = 0; attempt < 25; attempt++) {
            StringBuilder builder = new StringBuilder("HTL-");
            for (int i = 0; i < 8; i++) {
                builder.append(REFERENCE_ALPHABET.charAt(RANDOM.nextInt(REFERENCE_ALPHABET.length())));
            }
            String reference = builder.toString();
            if (!bookingRepository.existsByBookingReference(reference)) {
                return reference;
            }
        }
        throw new IllegalStateException("Unable to generate a unique booking reference");
    }
}
