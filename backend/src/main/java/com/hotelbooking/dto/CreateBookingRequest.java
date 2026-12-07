package com.hotelbooking.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CreateBookingRequest {

    @NotNull(message = "Room id is required")
    private Long roomId;

    private Long hotelId;

    @NotNull(message = "Check-in date is required")
    private LocalDate checkInDate;

    @NotNull(message = "Check-out date is required")
    private LocalDate checkOutDate;

    @Positive(message = "Number of guests must be positive")
    private Integer numberOfGuests;

    /**
     * Alias accepted for frontend compatibility ("guests" is used by the
     * StayEase React client).
     */
    @Positive(message = "Number of guests must be positive")
    private Integer guests;

    @Size(max = 500, message = "Special requests must not exceed 500 characters")
    private String specialRequests;

    public int resolveNumberOfGuests() {
        if (numberOfGuests != null) {
            return numberOfGuests;
        }
        return guests != null ? guests : 0;
    }
}
