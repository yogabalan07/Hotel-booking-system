package com.hotelbooking.repository;

import com.hotelbooking.entity.BookingStatus;
import com.hotelbooking.entity.Room;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Long> {

    List<Room> findByHotelIdOrderByRoomNumberAsc(Long hotelId);

    @Query("select r from Room r join fetch r.hotel h where h.id = :hotelId order by r.roomNumber asc")
    List<Room> findRoomsWithHotelByHotelId(@Param("hotelId") Long hotelId);

    @Query("select r from Room r join fetch r.hotel order by r.hotel.name asc, r.roomNumber asc")
    List<Room> findAllWithHotel();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Room r where r.id = :id")
    Optional<Room> findByIdForUpdate(@Param("id") Long id);

    boolean existsByHotelIdAndRoomNumber(Long hotelId, String roomNumber);

    boolean existsByHotelIdAndRoomNumberAndIdNot(Long hotelId, String roomNumber, Long id);

    @Query("select min(r.pricePerNight) from Room r where r.hotel.id = :hotelId")
    BigDecimal findMinPriceByHotelId(@Param("hotelId") Long hotelId);

    long countByHotelId(Long hotelId);

    @Query("""
            select r from Room r
            where r.hotel.id = :hotelId
              and r.available = true
              and r.id not in (
                  select b.room.id from Booking b
                  where b.status in :statuses
                    and b.checkInDate < :checkOut
                    and b.checkOutDate > :checkIn
              )
            order by r.pricePerNight asc
            """)
    List<Room> findAvailableRooms(
            @Param("hotelId") Long hotelId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut,
            @Param("statuses") Collection<BookingStatus> statuses
    );
}
