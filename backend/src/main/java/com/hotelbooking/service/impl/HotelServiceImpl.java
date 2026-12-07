package com.hotelbooking.service.impl;

import com.hotelbooking.dto.HotelRequest;
import com.hotelbooking.dto.HotelResponse;
import com.hotelbooking.entity.Hotel;
import com.hotelbooking.entity.Room;
import com.hotelbooking.exception.BookingConflictException;
import com.hotelbooking.exception.ResourceNotFoundException;
import com.hotelbooking.repository.BookingRepository;
import com.hotelbooking.repository.HotelRepository;
import com.hotelbooking.repository.RoomRepository;
import com.hotelbooking.service.HotelService;
import com.hotelbooking.util.DtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class HotelServiceImpl implements HotelService {

    private final HotelRepository hotelRepository;
    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;

    @Override
    @Transactional(readOnly = true)
    public List<HotelResponse> getAllHotels() {
        return hotelRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::mapHotel)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public HotelResponse getHotelById(Long id) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with id: " + id));
        return mapHotel(hotel);
    }

    @Override
    @Transactional(readOnly = true)
    public List<HotelResponse> searchHotels(String location) {
        if (location == null || location.trim().isEmpty()) {
            return getAllHotels();
        }
        String query = location.trim();
        return hotelRepository
                .findByLocationContainingIgnoreCaseOrNameContainingIgnoreCaseOrderByCreatedAtDesc(query, query)
                .stream()
                .map(this::mapHotel)
                .toList();
    }

    @Override
    @Transactional
    public HotelResponse createHotel(HotelRequest request) {
        Hotel hotel = Hotel.builder()
                .name(request.getName().trim())
                .location(request.getLocation().trim())
                .address(trimToNull(request.getAddress()))
                .description(request.getDescription().trim())
                .amenities(request.getAmenities().trim())
                .imageUrl(trimToNull(request.getImageUrl()))
                .rating(request.getRating())
                .build();

        return mapHotel(hotelRepository.save(hotel));
    }

    @Override
    @Transactional
    public HotelResponse updateHotel(Long id, HotelRequest request) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with id: " + id));

        hotel.setName(request.getName().trim());
        hotel.setLocation(request.getLocation().trim());
        hotel.setAddress(trimToNull(request.getAddress()));
        hotel.setDescription(request.getDescription().trim());
        hotel.setAmenities(request.getAmenities().trim());
        hotel.setImageUrl(trimToNull(request.getImageUrl()));
        hotel.setRating(request.getRating());

        return mapHotel(hotelRepository.save(hotel));
    }

    @Override
    @Transactional
    public void deleteHotel(Long id) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with id: " + id));

        List<Room> rooms = roomRepository.findByHotelIdOrderByRoomNumberAsc(id);
        if (!rooms.isEmpty()) {
            List<Long> roomIds = rooms.stream().map(Room::getId).toList();
            long bookings = bookingRepository.countByRoomIdIn(roomIds);
            if (bookings > 0) {
                throw new BookingConflictException(
                        "Cannot delete hotel because its rooms have existing bookings. " +
                                "Cancel or remove the bookings first.");
            }
        }

        hotelRepository.delete(hotel);
    }

    private HotelResponse mapHotel(Hotel hotel) {
        return DtoMapper.toHotelResponse(
                hotel,
                roomRepository.findMinPriceByHotelId(hotel.getId())
        );
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
