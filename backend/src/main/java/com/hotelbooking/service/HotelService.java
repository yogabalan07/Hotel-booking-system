package com.hotelbooking.service;

import com.hotelbooking.dto.HotelRequest;
import com.hotelbooking.dto.HotelResponse;

import java.util.List;

public interface HotelService {

    List<HotelResponse> getAllHotels();

    HotelResponse getHotelById(Long id);

    List<HotelResponse> searchHotels(String location);

    HotelResponse createHotel(HotelRequest request);

    HotelResponse updateHotel(Long id, HotelRequest request);

    void deleteHotel(Long id);
}
