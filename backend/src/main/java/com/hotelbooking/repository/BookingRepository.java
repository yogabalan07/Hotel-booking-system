package com.hotelbooking.repository;

import com.hotelbooking.entity.Booking;
import com.hotelbooking.entity.BookingStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @EntityGraph(attributePaths = {"user", "room", "room.hotel"})
    List<Booking> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"user", "room", "room.hotel"})
    List<Booking> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"user", "room", "room.hotel", "payment"})
    @Query("select b from Booking b where b.id = :id")
    Optional<Booking> findDetailedById(@Param("id") Long id);

    long countByUserId(Long userId);

    boolean existsByBookingReference(String bookingReference);

    boolean existsByRoomId(Long roomId);

    @Query("select count(b) from Booking b where b.room.id in :roomIds")
    long countByRoomIdIn(@Param("roomIds") Collection<Long> roomIds);

    @Query("""
            select count(b) from Booking b
            where b.room.id = :roomId
              and b.status in :statuses
              and b.checkInDate < :checkOut
              and b.checkOutDate > :checkIn
            """)
    long countOverlappingBookings(
            @Param("roomId") Long roomId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut,
            @Param("statuses") Collection<BookingStatus> statuses
    );

    @Query("""
            select count(b) from Booking b
            where b.room.id = :roomId
              and b.id <> :excludeId
              and b.status in :statuses
              and b.checkInDate < :checkOut
              and b.checkOutDate > :checkIn
            """)
    long countOverlappingBookingsExcluding(
            @Param("roomId") Long roomId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut,
            @Param("statuses") Collection<BookingStatus> statuses,
            @Param("excludeId") Long excludeId
    );
}
