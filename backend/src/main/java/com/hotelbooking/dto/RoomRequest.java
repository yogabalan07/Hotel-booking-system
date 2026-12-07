package com.hotelbooking.dto;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.hotelbooking.entity.RoomType;
import com.hotelbooking.util.FlexibleStringDeserializer;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RoomRequest {

    @NotNull(message = "Hotel id is required")
    private Long hotelId;

    @NotBlank(message = "Room number is required")
    @Size(max = 20, message = "Room number must not exceed 20 characters")
    private String roomNumber;

    @NotNull(message = "Room type is required")
    private RoomType roomType;

    @NotNull(message = "Capacity is required")
    @Positive(message = "Capacity must be positive")
    @Max(value = 100, message = "Capacity is unrealistic")
    private Integer capacity;

    @NotNull(message = "Price per night is required")
    @DecimalMin(value = "0.01", message = "Price per night must be greater than zero")
    @Digits(integer = 8, fraction = 2, message = "Price per night must have at most 2 decimal places")
    private BigDecimal pricePerNight;

    private Boolean available;

    @Size(max = 1000, message = "Description must not exceed 1000 characters")
    private String description;

    @Size(max = 1000, message = "Facilities must not exceed 1000 characters")
    @JsonDeserialize(using = FlexibleStringDeserializer.class)
    private String facilities;
}
