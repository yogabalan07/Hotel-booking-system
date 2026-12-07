package com.hotelbooking.util;

import com.hotelbooking.dto.BookingResponse;
import com.hotelbooking.dto.CustomerResponse;
import com.hotelbooking.dto.HotelResponse;
import com.hotelbooking.dto.RoomResponse;
import com.hotelbooking.dto.UserProfileResponse;
import com.hotelbooking.entity.Booking;
import com.hotelbooking.entity.Hotel;
import com.hotelbooking.entity.Room;
import com.hotelbooking.entity.User;

import java.math.BigDecimal;
import java.util.List;

public final class DtoMapper {

    private DtoMapper() {
    }

    public static HotelResponse toHotelResponse(Hotel hotel, BigDecimal startingPrice) {
        return HotelResponse.builder()
                .id(hotel.getId())
                .name(hotel.getName())
                .location(hotel.getLocation())
                .address(hotel.getAddress())
                .description(hotel.getDescription())
                .amenities(hotel.getAmenities())
                .imageUrl(hotel.getImageUrl())
                .rating(hotel.getRating())
                .startingPrice(startingPrice)
                .createdAt(hotel.getCreatedAt())
                .build();
    }

    public static RoomResponse toRoomResponse(Room room) {
        Hotel hotel = room.getHotel();
        return RoomResponse.builder()
                .id(room.getId())
                .hotelId(hotel != null ? hotel.getId() : null)
                .hotelName(hotel != null ? hotel.getName() : null)
                .hotelLocation(hotel != null ? hotel.getLocation() : null)
                .roomNumber(room.getRoomNumber())
                .roomType(room.getRoomType() != null ? room.getRoomType().name() : null)
                .capacity(room.getCapacity())
                .pricePerNight(room.getPricePerNight())
                .description(room.getDescription())
                .available(room.getAvailable())
                .facilities(room.getFacilities())
                .createdAt(room.getCreatedAt())
                .build();
    }

    public static BookingResponse toBookingResponse(Booking booking) {
        Room room = booking.getRoom();
        Hotel hotel = room != null ? room.getHotel() : null;
        User user = booking.getUser();

        return BookingResponse.builder()
                .id(booking.getId())
                .bookingReference(booking.getBookingReference())
                .hotelId(hotel != null ? hotel.getId() : null)
                .hotelName(hotel != null ? hotel.getName() : null)
                .hotelLocation(hotel != null ? hotel.getLocation() : null)
                .roomId(room != null ? room.getId() : null)
                .roomNumber(room != null ? room.getRoomNumber() : null)
                .roomType(room != null && room.getRoomType() != null ? room.getRoomType().name() : null)
                .customerId(user != null ? user.getId() : null)
                .customerName(user != null ? user.getName() : null)
                .customerEmail(user != null ? user.getEmail() : null)
                .checkInDate(booking.getCheckInDate())
                .checkOutDate(booking.getCheckOutDate())
                .numberOfGuests(booking.getNumberOfGuests())
                .guests(booking.getNumberOfGuests())
                .numberOfNights(booking.getNumberOfNights())
                .pricePerNight(room != null ? room.getPricePerNight() : null)
                .totalAmount(booking.getTotalAmount())
                .totalPrice(booking.getTotalAmount())
                .status(booking.getStatus() != null ? booking.getStatus().name() : null)
                .specialRequests(booking.getSpecialRequests())
                .createdAt(booking.getCreatedAt())
                .build();
    }

    public static CustomerResponse toCustomerResponse(User user,
                                                      long totalBookings,
                                                      List<BookingResponse> bookings) {
        return CustomerResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole() != null ? user.getRole().name() : null)
                .createdAt(user.getCreatedAt())
                .registrationDate(user.getCreatedAt())
                .totalBookings(totalBookings)
                .bookings(bookings)
                .build();
    }

    public static UserProfileResponse toUserProfileResponse(User user, long totalBookings) {
        return UserProfileResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole() != null ? user.getRole().name() : null)
                .createdAt(user.getCreatedAt())
                .totalBookings(totalBookings)
                .build();
    }
}
