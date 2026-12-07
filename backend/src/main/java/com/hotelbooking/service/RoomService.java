package com.hotelbooking.service;

import com.hotelbooking.dto.RoomRequest;
import com.hotelbooking.dto.RoomResponse;

import java.time.LocalDate;
import java.util.List;

public interface RoomService {

    List<RoomResponse> getRoomsByHotel(Long hotelId);

    RoomResponse getRoomById(Long roomId);

    List<RoomResponse> getAvailableRooms(Long hotelId, LocalDate checkIn, LocalDate checkOut);

    List<RoomResponse> getAllRooms();

    RoomResponse createRoom(RoomRequest request);

    RoomResponse updateRoom(Long roomId, RoomRequest request);

    void deleteRoom(Long roomId);
}
