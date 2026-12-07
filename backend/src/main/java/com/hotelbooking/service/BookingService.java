package com.hotelbooking.service;

import com.hotelbooking.dto.BookingResponse;
import com.hotelbooking.dto.CreateBookingRequest;

import java.util.List;

public interface BookingService {

    BookingResponse createBooking(CreateBookingRequest request, String userEmail);

    List<BookingResponse> getMyBookings(String userEmail);

    BookingResponse getBookingById(Long id, String userEmail);

    BookingResponse cancelMyBooking(Long id, String userEmail);

    List<BookingResponse> getAllBookings();

    BookingResponse getBookingByIdForAdmin(Long id);

    BookingResponse confirmBooking(Long id);

    BookingResponse cancelBookingByAdmin(Long id);
}
