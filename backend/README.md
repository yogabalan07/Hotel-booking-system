# StayEase Hotel Booking API

REST API backend for the StayEase hotel booking platform. Built with Spring Boot 3, Spring Security (JWT), Spring Data JPA, and MySQL. It exposes public hotel/room browsing, customer registration and bookings, and role-protected admin management.

This backend lives in `backend/` alongside the existing React/TypeScript frontend, which calls `http://localhost:8080/api`.

---

## Tech Stack

| Concern | Technology |
| --- | --- |
| Language | Java 17 |
| Framework | Spring Boot 3.3.5 |
| Web | Spring Web (MVC) |
| Persistence | Spring Data JPA / Hibernate |
| Database | MySQL 8 (H2 for tests) |
| Security | Spring Security + JWT (jjwt 0.12.6) |
| Validation | Jakarta Bean Validation |
| Build | Maven |
| Boilerplate | Lombok |

---

## Project Structure

```
backend/
├─ pom.xml
├─ .env.example
├─ Hotel-Booking-API.postman_collection.json
└─ src/
   ├─ main/
   │  ├─ java/com/hotelbooking/
   │  │  ├─ HotelBookingApplication.java
   │  │  ├─ config/        # SecurityConfig, DataInitializer
   │  │  ├─ controller/    # Auth, Hotel, Room, Booking, User, Admin*
   │  │  ├─ dto/           # Request/response models
   │  │  ├─ entity/        # User, Hotel, Room, Booking, Payment + enums
   │  │  ├─ exception/     # Custom exceptions + GlobalExceptionHandler
   │  │  ├─ repository/    # Spring Data repositories
   │  │  ├─ security/      # JWT service, filter, handlers
   │  │  ├─ service/       # Interfaces
   │  │  ├─ service/impl/  # Business logic
   │  │  └─ util/          # DtoMapper, SecurityUtils, deserializers
   │  └─ resources/application.properties
   └─ test/
      ├─ java/com/hotelbooking/HotelBookingIntegrationTest.java
      └─ resources/application-test.properties
```

---

## Prerequisites

- Java 17+
- Maven 3.8+
- MySQL 8+ running locally (or any reachable MySQL instance)
- Postman (optional, for the bundled collection)

---

## Database Setup

Create the database once:

```sql
CREATE DATABASE hotel_booking_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Tables are created/updated automatically by Hibernate (`ddl-auto=update`). No manual schema or seed SQL is required.

---

## Configuration

All settings have working defaults but can be overridden with environment variables. See `.env.example`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SERVER_PORT` | `8080` | HTTP port |
| `DB_URL` | `jdbc:mysql://localhost:3306/hotel_booking_db?...` | JDBC URL |
| `DB_USERNAME` | `root` | Database user |
| `DB_PASSWORD` | local dev value | Database password |
| `DDL_AUTO` | `update` | Hibernate schema mode |
| `SHOW_SQL` | `true` | Log SQL statements |
| `JWT_SECRET` | dev-only default | HMAC secret (32+ chars required) |
| `JWT_EXPIRATION_MS` | `86400000` | Token lifetime (24h) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Allowed frontend origins |
| `SEED_ADMIN` | `true` | Create the initial admin on startup |
| `ADMIN_NAME` | `StayEase Admin` | Seeded admin name |
| `ADMIN_EMAIL` | `admin@stayease.com` | Seeded admin email |
| `ADMIN_PASSWORD` | `Admin@12345` | Seeded admin password |
| `ADMIN_PHONE` | `9000000000` | Seeded admin phone |

> Spring Boot does not read `.env` files automatically. Export variables in your shell or IDE run configuration. Always set a strong `JWT_SECRET` and `DB_PASSWORD` outside local development.

On startup, `DataInitializer` creates the admin account if `SEED_ADMIN=true` and the email does not already exist.

**Default admin credentials**

```
Email:    admin@stayease.com
Password: Admin@12345
```

---

## Running the Application

From the `backend/` directory:

```powershell
# Run directly
mvn spring-boot:run

# Or build a jar and run it
mvn clean package
java -jar target/hotel-booking-backend-1.0.0.jar
```

The API is served at `http://localhost:8080/api`.

### Tests

```powershell
mvn test
```

Integration tests run against an in-memory H2 database (`src/test/resources/application-test.properties`) using MySQL compatibility mode, so MySQL does not need to be running for tests. `mvn clean package` also runs the tests before building the jar.

---

## Authentication

1. Register via `POST /api/auth/register` or log in via `POST /api/auth/login`.
2. The response contains a JWT `token`.
3. Send it on protected requests:

```
Authorization: Bearer <token>
```

Tokens contain the user id, email, and role, and expire after `JWT_EXPIRATION_MS`.

### Roles and Access

| Role | Granted to | Access |
| --- | --- | --- |
| `ROLE_CUSTOMER` | Self-registered users | Public browsing + own bookings |
| `ROLE_ADMIN` | Seeded/administrator accounts | Everything, including admin endpoints |

Public (no token): `GET /api/hotels/**`, `GET /api/rooms/**`.

---

## API Reference

Base URL: `http://localhost:8080/api`

### Authentication

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register a customer, returns JWT |
| POST | `/auth/login` | Public | Authenticate, returns JWT |

**Register body**

```json
{
  "name": "John Customer",
  "email": "john@example.com",
  "password": "Password123",
  "phone": "9876543210"
}
```

`phone` is optional. Email must be unique. Password must be at least 6 characters.

**Auth response**

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "type": "Bearer",
  "id": 2,
  "name": "John Customer",
  "email": "john@example.com",
  "role": "CUSTOMER"
}
```

### Hotels (public reads, admin writes)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/hotels` | Public | List all hotels |
| GET | `/hotels/{id}` | Public | Get one hotel |
| GET | `/hotels/search?location=Chennai` | Public | Search hotels by location |
| GET | `/hotels/{hotelId}/rooms` | Public | List rooms for a hotel |
| POST | `/admin/hotels` | Admin | Create hotel |
| PUT | `/admin/hotels/{id}` | Admin | Update hotel |
| DELETE | `/admin/hotels/{id}` | Admin | Delete hotel |

### Rooms

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/rooms/{id}` | Public | Get one room |
| GET | `/rooms/available?hotelId=1&checkIn=2027-06-10&checkOut=2027-06-12` | Public | Rooms free for the date range |
| POST | `/admin/rooms` | Admin | Create room |
| PUT | `/admin/rooms/{id}` | Admin | Update room |
| DELETE | `/admin/rooms/{id}` | Admin | Delete room |

**Room create/update body**

```json
{
  "hotelId": 1,
  "roomNumber": "101",
  "roomType": "DELUXE",
  "capacity": 3,
  "pricePerNight": 1200.00,
  "available": true,
  "description": "Deluxe room with sea view",
  "facilities": ["Wi-Fi", "Air Conditioning", "Smart TV"]
}
```

`roomType`: `SINGLE`, `DOUBLE`, `STANDARD`, `DELUXE`, `SUITE`, `PENTHOUSE` (case-insensitive).

### Bookings (customer)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/bookings` | Customer | Create a booking |
| GET | `/bookings/my` | Customer | List the caller's bookings |
| GET | `/bookings/{id}` | Customer | View own booking |
| PATCH | `/bookings/{id}/cancel` | Customer | Cancel own booking |

**Create booking body**

```json
{
  "hotelId": 1,
  "roomId": 1,
  "checkInDate": "2027-06-10",
  "checkOutDate": "2027-06-12",
  "guests": 2,
  "specialRequests": "High floor please"
}
```

`hotelId` is optional (derived from the room). `guests`/`numberOfGuests` are both accepted. The booking totals (`totalAmount`, with `totalPrice` alias) are calculated server-side from the room price and nights.

### Admin Management

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/admin/bookings` | Admin | List all bookings |
| PATCH | `/admin/bookings/{id}/confirm` | Admin | Confirm a booking |
| PATCH | `/admin/bookings/{id}/cancel` | Admin | Cancel any booking |
| GET | `/admin/customers` | Admin | List customers |
| GET | `/admin/customers/{id}` | Admin | View a customer |

### Current User

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/users/me` | Any authenticated | Current user's profile |

---

## Booking Rules and Conflict Prevention

- `checkInDate` must be before `checkOutDate`; past check-in dates are rejected.
- The room must exist, be marked available, and have `capacity >= guests`.
- Booking creation runs in a transaction that locks the room row (`PESSIMISTIC_WRITE`) before checking for overlaps, so concurrent requests cannot double-book the same room.
- Overlap rule: an existing `PENDING` or `CONFIRMED` booking conflicts when
  `existing.checkIn < requested.checkOut AND existing.checkOut > requested.checkIn`.
- Overlaps return **409 Conflict**.
- New bookings start as `PENDING`. Customers may cancel `PENDING` or `CONFIRMED` bookings; `CANCELLED` bookings cannot be cancelled again or confirmed.
- Booking references use the form `HTL-XXXXXXXX` (8 uppercase alphanumerics).

---

## Error Format

Errors return a consistent JSON body:

```json
{
  "timestamp": "2026-01-01T10:15:30",
  "status": 409,
  "error": "Conflict",
  "message": "Room is not available for the selected dates",
  "path": "/api/bookings",
  "fieldErrors": null
}
```

Validation failures (`400`) include a `fieldErrors` map. Common statuses:

| Status | Meaning |
| --- | --- |
| 400 | Invalid input/date range/capacity |
| 401 | Missing or invalid credentials/token |
| 403 | Authenticated but not allowed (e.g. another customer's booking) |
| 404 | Hotel/room/booking not found |
| 409 | Duplicate email or booking conflict |
| 500 | Unexpected server error |

---

## Postman Collection

Import `Hotel-Booking-API.postman_collection.json` (in this folder) into Postman.

- Uses a `baseUrl` variable defaulting to `http://localhost:8080/api`.
- Run folders in order with the Collection Runner: **Auth → Admin - Setup → Public - Hotels → Public - Rooms → Customer - Bookings → Admin - Management**.
- Auth requests store `customerToken`, `adminToken`, and `secondCustomerToken`.
- Setup requests store `hotelId`, `roomId`, and related IDs for later requests.
- Registration uses timestamped emails, so the collection can be re-run without duplicate-email conflicts.

---

## Frontend Integration Notes

- Frontend API base URL is expected at `http://localhost:8080/api`.
- CORS allows `http://localhost:5173` (Vite) and `http://localhost:3000` by default.
- Responses include frontend-friendly aliases: `guests`/`numberOfGuests` and `totalPrice`/`totalAmount`.
- Amenities/facilities accept either a JSON array or a comma-separated string.
- Dates use ISO `yyyy-MM-dd`; timestamps are ISO-8601 without numeric timestamps.

---

## Limitations

- No email verification, password reset, or refresh tokens.
- No payment gateway integration; a `Payment` entity exists for future use.
- Hotel search filters by location only.
- Designed for local/single-instance use; JWT secret and DB credentials must be supplied via environment variables for any shared deployment.
