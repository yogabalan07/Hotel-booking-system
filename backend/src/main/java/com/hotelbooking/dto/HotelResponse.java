package com.hotelbooking.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HotelResponse {

    private Long id;
    private String name;
    private String location;
    private String address;
    private String description;
    private String amenities;
    private String imageUrl;
    private Double rating;
    private BigDecimal startingPrice;
    private LocalDateTime createdAt;
}
