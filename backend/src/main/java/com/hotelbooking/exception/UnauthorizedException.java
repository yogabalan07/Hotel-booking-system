package com.hotelbooking.exception;

/**
 * Thrown when an authenticated user tries to access a resource they do not
 * own or are not allowed to manage. Mapped to HTTP 403.
 */
public class UnauthorizedException extends RuntimeException {

    public UnauthorizedException(String message) {
        super(message);
    }
}
