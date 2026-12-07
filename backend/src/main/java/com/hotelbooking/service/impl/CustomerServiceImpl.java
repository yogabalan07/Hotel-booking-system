package com.hotelbooking.service.impl;

import com.hotelbooking.dto.BookingResponse;
import com.hotelbooking.dto.CustomerResponse;
import com.hotelbooking.entity.Role;
import com.hotelbooking.entity.User;
import com.hotelbooking.exception.ResourceNotFoundException;
import com.hotelbooking.repository.BookingRepository;
import com.hotelbooking.repository.UserRepository;
import com.hotelbooking.service.CustomerService;
import com.hotelbooking.util.DtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomerServiceImpl implements CustomerService {

    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;

    @Override
    @Transactional(readOnly = true)
    public List<CustomerResponse> getAllCustomers() {
        return userRepository.findByRoleOrderByCreatedAtDesc(Role.CUSTOMER).stream()
                .map(customer -> DtoMapper.toCustomerResponse(
                        customer,
                        bookingRepository.countByUserId(customer.getId()),
                        null
                ))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CustomerResponse getCustomerById(Long id) {
        User customer = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id: " + id));

        if (customer.getRole() != Role.CUSTOMER) {
            throw new ResourceNotFoundException("Customer not found with id: " + id);
        }

        List<BookingResponse> bookings = bookingRepository
                .findByUserIdOrderByCreatedAtDesc(customer.getId()).stream()
                .map(DtoMapper::toBookingResponse)
                .toList();

        return DtoMapper.toCustomerResponse(customer, bookings.size(), bookings);
    }
}
