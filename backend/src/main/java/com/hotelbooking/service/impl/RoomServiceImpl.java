package com.hotelbooking.service.impl;

import com.hotelbooking.dto.RoomRequest;
import com.hotelbooking.dto.RoomResponse;
import com.hotelbooking.entity.BookingStatus;
import com.hotelbooking.entity.Hotel;
import com.hotelbooking.entity.Room;
import com.hotelbooking.exception.BookingConflictException;
import com.hotelbooking.exception.DuplicateResourceException;
import com.hotelbooking.exception.InvalidBookingException;
import com.hotelbooking.exception.ResourceNotFoundException;
import com.hotelbooking.repository.BookingRepository;
import com.hotelbooking.repository.HotelRepository;
import com.hotelbooking.repository.RoomRepository;
import com.hotelbooking.service.RoomService;
import com.hotelbooking.util.DtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RoomServiceImpl implements RoomService {

    private static final List<BookingStatus> BLOCKING_STATUSES =
            List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED);

    private final RoomRepository roomRepository;
    private final HotelRepository hotelRepository;
    private final BookingRepository bookingRepository;

    @Override
    @Transactional(readOnly = true)
    public List<RoomResponse> getRoomsByHotel(Long hotelId) {
        requireHotel(hotelId);
        return roomRepository.findRoomsWithHotelByHotelId(hotelId).stream()
                .map(DtoMapper::toRoomResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RoomResponse getRoomById(Long roomId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with id: " + roomId));
        return DtoMapper.toRoomResponse(room);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoomResponse> getAvailableRooms(Long hotelId, LocalDate checkIn, LocalDate checkOut) {
        validateDateRange(checkIn, checkOut);
        requireHotel(hotelId);

        return roomRepository.findAvailableRooms(hotelId, checkIn, checkOut, BLOCKING_STATUSES).stream()
                .map(DtoMapper::toRoomResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoomResponse> getAllRooms() {
        return roomRepository.findAllWithHotel().stream()
                .map(DtoMapper::toRoomResponse)
                .toList();
    }

    @Override
    @Transactional
    public RoomResponse createRoom(RoomRequest request) {
        Hotel hotel = requireHotel(request.getHotelId());
        String roomNumber = request.getRoomNumber().trim();

        if (roomRepository.existsByHotelIdAndRoomNumber(hotel.getId(), roomNumber)) {
            throw new DuplicateResourceException(
                    "Room number " + roomNumber + " already exists for this hotel");
        }

        Room room = Room.builder()
                .hotel(hotel)
                .roomNumber(roomNumber)
                .roomType(request.getRoomType())
                .capacity(request.getCapacity())
                .pricePerNight(request.getPricePerNight())
                .description(trimToNull(request.getDescription()))
                .facilities(trimToNull(request.getFacilities()))
                .available(request.getAvailable() == null ? Boolean.TRUE : request.getAvailable())
                .build();

        return DtoMapper.toRoomResponse(roomRepository.save(room));
    }

    @Override
    @Transactional
    public RoomResponse updateRoom(Long roomId, RoomRequest request) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with id: " + roomId));
        Hotel hotel = requireHotel(request.getHotelId());
        String roomNumber = request.getRoomNumber().trim();

        boolean hotelChanged = !hotel.getId().equals(room.getHotel().getId());
        boolean numberChanged = !roomNumber.equalsIgnoreCase(room.getRoomNumber());
        if ((hotelChanged || numberChanged)
                && roomRepository.existsByHotelIdAndRoomNumberAndIdNot(
                        hotel.getId(), roomNumber, room.getId())) {
            throw new DuplicateResourceException(
                    "Room number " + roomNumber + " already exists for this hotel");
        }

        room.setHotel(hotel);
        room.setRoomNumber(roomNumber);
        room.setRoomType(request.getRoomType());
        room.setCapacity(request.getCapacity());
        room.setPricePerNight(request.getPricePerNight());
        room.setDescription(trimToNull(request.getDescription()));
        room.setFacilities(trimToNull(request.getFacilities()));
        if (request.getAvailable() != null) {
            room.setAvailable(request.getAvailable());
        }

        return DtoMapper.toRoomResponse(roomRepository.save(room));
    }

    @Override
    @Transactional
    public void deleteRoom(Long roomId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with id: " + roomId));

        if (bookingRepository.existsByRoomId(roomId)) {
            throw new BookingConflictException(
                    "Cannot delete room because it has existing bookings. " +
                            "Cancel or remove the bookings first.");
        }

        roomRepository.delete(room);
    }

    private Hotel requireHotel(Long hotelId) {
        return hotelRepository.findById(hotelId)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with id: " + hotelId));
    }

    private void validateDateRange(LocalDate checkIn, LocalDate checkOut) {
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

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
