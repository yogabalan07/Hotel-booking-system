package com.hotelbooking.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingResponse {

    private Long id;
    private String bookingReference;

    private Long hotelId;
    private String hotelName;
    private String hotelLocation;

    private Long roomId;
    private String roomNumber;
    private String roomType;

    private Long customerId;
    private String customerName;
    private String customerEmail;

    private LocalDate checkInDate;
    private LocalDate checkOutDate;

    private Integer numberOfGuests;
    /** Alias used by the frontend. */
    private Integer guests;

    private Integer numberOfNights;
    private BigDecimal pricePerNight;
    private BigDecimal totalAmount;
    /** Alias used by the frontend. */
    private BigDecimal totalPrice;

    private String status;
    private String specialRequests;
    private LocalDateTime createdAt;
}
