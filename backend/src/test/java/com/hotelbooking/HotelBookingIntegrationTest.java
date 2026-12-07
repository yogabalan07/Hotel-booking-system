package com.hotelbooking;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HotelBookingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void registrationLoginAndSecurityRules() throws Exception {
        String email = uniqueEmail("reg");

        MvcResult register = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Jane Customer","email":"%s","password":"Password123","phone":"9876543210"}
                                """.formatted(email)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode registered = readJson(register);
        assertThat(registered.get("token").asText()).isNotBlank();
        assertThat(registered.get("role").asText()).isEqualTo("CUSTOMER");
        assertThat(registered.get("email").asText()).isEqualTo(email);

        // Duplicate email -> 409
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Jane Duplicate","email":"%s","password":"Password123"}
                                """.formatted(email)))
                .andExpect(status().isConflict());

        // Invalid credentials -> 401
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"WrongPassword"}
                                """.formatted(email)))
                .andExpect(status().isUnauthorized());

        // Admin login works with seeded account
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@stayease.com","password":"Admin@12345"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(readJson(adminLogin).get("role").asText()).isEqualTo("ADMIN");

        // Customer cannot reach admin endpoints
        String customerToken = registered.get("token").asText();
        mockMvc.perform(get("/api/admin/bookings").header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/customers").header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        // Protected endpoint without token -> 401
        mockMvc.perform(get("/api/bookings/my"))
                .andExpect(status().isUnauthorized());

        // Public hotel listing is open
        mockMvc.perform(get("/api/hotels"))
                .andExpect(status().isOk());
    }

    @Test
    void bookingLifecyclePreventsDoubleBookingAndEnforcesOwnership() throws Exception {
        String adminToken = login("admin@stayease.com", "Admin@12345");
        String customerOneEmail = uniqueEmail("customer1");
        String customerTwoEmail = uniqueEmail("customer2");
        String customerOneToken = register(customerOneEmail);
        String customerTwoToken = register(customerTwoEmail);

        // Admin creates a hotel
        MvcResult hotelResult = mockMvc.perform(post("/api/admin/hotels")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Integration Grand","location":"Chennai",
                                 "description":"A comfortable hotel used by integration tests.",
                                 "amenities":["Wi-Fi","Pool","Breakfast"],
                                 "imageUrl":"https://example.com/hotel.jpg","rating":4.5}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long hotelId = readJson(hotelResult).get("id").asLong();

        // Admin creates a room (price 1200, capacity 3)
        MvcResult roomResult = mockMvc.perform(post("/api/admin/rooms")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"hotelId":%d,"roomNumber":"101","roomType":"DELUXE",
                                 "capacity":3,"pricePerNight":1200.00,"available":true,
                                 "facilities":["Wi-Fi","Air Conditioning"]}
                                """.formatted(hotelId)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode room = readJson(roomResult);
        long roomId = room.get("id").asLong();
        assertThat(room.get("hotelId").asLong()).isEqualTo(hotelId);
        assertThat(room.get("facilities").asText()).contains("Wi-Fi");

        LocalDate checkIn = LocalDate.now().plusDays(10);
        LocalDate checkOut = LocalDate.now().plusDays(12);

        // Available rooms include the new room
        MvcResult available = mockMvc.perform(get("/api/rooms/available")
                        .param("hotelId", String.valueOf(hotelId))
                        .param("checkIn", checkIn.toString())
                        .param("checkOut", checkOut.toString()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(readJson(available)).anyMatch(node -> node.get("id").asLong() == roomId);

        // Customer one creates a booking
        MvcResult bookingResult = mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + customerOneToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"hotelId":%d,"roomId":%d,"checkInDate":"%s","checkOutDate":"%s",
                                 "guests":2,"specialRequests":"High floor"}
                                """.formatted(hotelId, roomId, checkIn, checkOut)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode booking = readJson(bookingResult);
        long bookingId = booking.get("id").asLong();
        assertThat(booking.get("status").asText()).isEqualTo("PENDING");
        assertThat(booking.get("numberOfNights").asInt()).isEqualTo(2);
        assertThat(booking.get("numberOfGuests").asInt()).isEqualTo(2);
        assertThat(booking.get("guests").asInt()).isEqualTo(2);
        assertThat(booking.get("totalAmount").decimalValue())
                .isEqualByComparingTo(new BigDecimal("2400.00"));
        assertThat(booking.get("totalPrice").decimalValue())
                .isEqualByComparingTo(new BigDecimal("2400.00"));
        assertThat(booking.get("bookingReference").asText()).startsWith("HTL-");

        // Overlapping booking by another customer -> 409
        LocalDate overlapIn = checkIn.plusDays(1);
        LocalDate overlapOut = checkOut.plusDays(1);
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + customerTwoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roomId":%d,"checkInDate":"%s","checkOutDate":"%s","numberOfGuests":1}
                                """.formatted(roomId, overlapIn, overlapOut)))
                .andExpect(status().isConflict());

        // Customer two cannot read customer one's booking
        mockMvc.perform(get("/api/bookings/{id}", bookingId)
                        .header("Authorization", "Bearer " + customerTwoToken))
                .andExpect(status().isForbidden());

        // Owner can read their booking and list
        mockMvc.perform(get("/api/bookings/{id}", bookingId)
                        .header("Authorization", "Bearer " + customerOneToken))
                .andExpect(status().isOk());
        MvcResult myBookings = mockMvc.perform(get("/api/bookings/my")
                        .header("Authorization", "Bearer " + customerOneToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(readJson(myBookings)).anyMatch(node -> node.get("id").asLong() == bookingId);

        // Admin confirms the booking
        MvcResult confirmed = mockMvc.perform(patch("/api/admin/bookings/{id}/confirm", bookingId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(readJson(confirmed).get("status").asText()).isEqualTo("CONFIRMED");

        // Confirmed booking blocks availability
        MvcResult blocked = mockMvc.perform(get("/api/rooms/available")
                        .param("hotelId", String.valueOf(hotelId))
                        .param("checkIn", checkIn.toString())
                        .param("checkOut", checkOut.toString()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(readJson(blocked)).noneMatch(node -> node.get("id").asLong() == roomId);

        // Capacity validation (max 3) -> 400
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + customerTwoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roomId":%d,"checkInDate":"%s","checkOutDate":"%s","guests":5}
                                """.formatted(roomId, checkIn.plusDays(20), checkOut.plusDays(20))))
                .andExpect(status().isBadRequest());

        // Invalid room -> 404
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + customerTwoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roomId":999999,"checkInDate":"%s","checkOutDate":"%s","guests":1}
                                """.formatted(checkIn.plusDays(20), checkOut.plusDays(20))))
                .andExpect(status().isNotFound());

        // Invalid date range -> 400
        mockMvc.perform(get("/api/rooms/available")
                        .param("hotelId", String.valueOf(hotelId))
                        .param("checkIn", checkOut.toString())
                        .param("checkOut", checkIn.toString()))
                .andExpect(status().isBadRequest());

        // Customer cancels their booking
        MvcResult cancelled = mockMvc.perform(patch("/api/bookings/{id}/cancel", bookingId)
                        .header("Authorization", "Bearer " + customerOneToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(readJson(cancelled).get("status").asText()).isEqualTo("CANCELLED");

        // Cancelled booking frees the dates
        MvcResult reopened = mockMvc.perform(get("/api/rooms/available")
                        .param("hotelId", String.valueOf(hotelId))
                        .param("checkIn", checkIn.toString())
                        .param("checkOut", checkOut.toString()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(readJson(reopened)).anyMatch(node -> node.get("id").asLong() == roomId);

        // Cancelled bookings cannot be confirmed
        mockMvc.perform(patch("/api/admin/bookings/{id}/confirm", bookingId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        // Admin can update room price and hotel details
        mockMvc.perform(put("/api/admin/rooms/{id}", roomId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"hotelId":%d,"roomNumber":"101","roomType":"DELUXE",
                                 "capacity":3,"pricePerNight":1500.00,"available":true}
                                """.formatted(hotelId)))
                .andExpect(status().isOk());
        mockMvc.perform(put("/api/admin/hotels/{id}", hotelId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Integration Grand Updated","location":"Chennai",
                                 "description":"Updated description for the integration hotel.",
                                 "amenities":"Wi-Fi, Pool, Spa","rating":4.8}
                                """))
                .andExpect(status().isOk());

        // Admin views all bookings and customers
        mockMvc.perform(get("/api/admin/bookings").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        MvcResult customers = mockMvc.perform(get("/api/admin/customers")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(readJson(customers)).anyMatch(node -> node.get("email").asText().equals(customerOneEmail));

        // A room with bookings cannot be deleted
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/api/admin/rooms/{id}", roomId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict());

        // A fresh room/hotel with no bookings can be deleted
        MvcResult extraRoom = mockMvc.perform(post("/api/admin/rooms")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"hotelId":%d,"roomNumber":"202","roomType":"STANDARD",
                                 "capacity":2,"pricePerNight":900.00,"available":true}
                                """.formatted(hotelId)))
                .andExpect(status().isCreated())
                .andReturn();
        long extraRoomId = readJson(extraRoom).get("id").asLong();
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/api/admin/rooms/{id}", extraRoomId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }

    private String register(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Test Customer","email":"%s","password":"Password123"}
                                """.formatted(email)))
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(result).get("token").asText();
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        return readJson(result).get("token").asText();
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }
}
