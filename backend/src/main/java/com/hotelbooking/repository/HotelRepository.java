package com.hotelbooking.repository;

import com.hotelbooking.entity.Hotel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HotelRepository extends JpaRepository<Hotel, Long> {

    List<Hotel> findAllByOrderByCreatedAtDesc();

    List<Hotel> findByLocationContainingIgnoreCaseOrNameContainingIgnoreCaseOrderByCreatedAtDesc(
            String location,
            String name
    );

    long countByLocationContainingIgnoreCase(String location);
}
