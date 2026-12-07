package com.hotelbooking.config;

import com.hotelbooking.entity.Role;
import com.hotelbooking.entity.User;
import com.hotelbooking.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds the initial administrator account from controlled configuration.
 *
 * <p>Public registration is hard-coded to CUSTOMER, so this is the only way an
 * ADMIN account is created. Credentials can be supplied through environment
 * variables (ADMIN_EMAIL / ADMIN_PASSWORD) and never logged.</p>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.admin:true}")
    private boolean seedAdmin;

    @Value("${app.admin.name:StayEase Admin}")
    private String adminName;

    @Value("${app.admin.email:admin@stayease.com}")
    private String adminEmail;

    @Value("${app.admin.password:Admin@12345}")
    private String adminPassword;

    @Value("${app.admin.phone:9000000000}")
    private String adminPhone;

    @Override
    public void run(String... args) {
        if (!seedAdmin) {
            return;
        }

        String email = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            log.info("Admin account already exists: {}", email);
            return;
        }

        User admin = User.builder()
                .name(adminName)
                .email(email)
                .password(passwordEncoder.encode(adminPassword))
                .phone(adminPhone)
                .role(Role.ADMIN)
                .build();

        userRepository.save(admin);
        log.info("Seeded initial admin account: {}", email);
    }
}
