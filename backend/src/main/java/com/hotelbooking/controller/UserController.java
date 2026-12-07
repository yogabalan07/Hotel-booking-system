package com.hotelbooking.controller;

import com.hotelbooking.dto.UserProfileResponse;
import com.hotelbooking.service.UserService;
import com.hotelbooking.util.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public UserProfileResponse getCurrentUserProfile() {
        return userService.getCurrentUserProfile(SecurityUtils.currentUserEmail());
    }
}
