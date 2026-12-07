package com.hotelbooking.service.impl;

import com.hotelbooking.dto.UserProfileResponse;
import com.hotelbooking.entity.User;
import com.hotelbooking.exception.ResourceNotFoundException;
import com.hotelbooking.repository.BookingRepository;
import com.hotelbooking.repository.UserRepository;
import com.hotelbooking.service.UserService;
import com.hotelbooking.util.DtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;

    @Override
    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentUserProfile(String email) {
        User user = userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("User account was not found"));
        long totalBookings = bookingRepository.countByUserId(user.getId());
        return DtoMapper.toUserProfileResponse(user, totalBookings);
    }
}
