package com.hotelbooking.entity;

import com.fasterxml.jackson.annotation.JsonCreator;

/**
 * Room categories supported by the platform.
 *
 * <p>SINGLE and DOUBLE are part of the core specification. STANDARD and
 * PENTHOUSE are included so the existing StayEase frontend can submit the same
 * room type labels it exposes in its admin room form.</p>
 */
public enum RoomType {
    SINGLE,
    DOUBLE,
    STANDARD,
    DELUXE,
    SUITE,
    PENTHOUSE;

    @JsonCreator
    public static RoomType fromValue(String value) {
        if (value == null) {
            return null;
        }
        return RoomType.valueOf(value.trim().toUpperCase());
    }
}
