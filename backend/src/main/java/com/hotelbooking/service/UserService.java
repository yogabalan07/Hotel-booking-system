package com.hotelbooking.service;

import com.hotelbooking.dto.UserProfileResponse;

public interface UserService {

    UserProfileResponse getCurrentUserProfile(String email);
}
