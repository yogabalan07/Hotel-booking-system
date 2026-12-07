
# StayEase – Hotel Booking Management System

StayEase is a full-stack hotel booking management system that allows customers to discover hotels, explore available rooms, and manage their reservations. It also provides administrators with tools to manage hotels, rooms, pricing, and customer bookings.

## Features

### Customer
- User registration and login
- Browse and search hotels by location
- View hotel details and room information
- Check room availability
- Book rooms with check-in and check-out dates
- Calculate booking amounts
- View booking history
- Cancel bookings

### Admin
- Secure administrator login
- Add, update, and delete hotels
- Manage hotel rooms and room types
- Manage room prices and availability
- View all customer bookings
- Manage booking statuses
- View customer information

### Booking Management
- Unique booking reference
- Check-in and check-out date management
- Automatic total price calculation
- Booking status management
- Prevention of overlapping room reservations

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Backend | Java, Spring Boot |
| Database | MySQL 8 |
| ORM | Spring Data JPA, Hibernate |
| Security | Spring Security, JWT |
| Build Tool | Maven |
| API Testing | Postman |
| Version Control | Git, GitHub |

## Project Structure

```text
stayease/
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── backend/
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       └── resources/
│   │           └── application.properties
│   └── pom.xml
│
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the project:

- Java JDK 17 or later
- Node.js and npm
- MySQL Server 8.0 or later
- Apache Maven
- Postman

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/yogabalan07/Hotel-booking-system.git
cd Hotel-booking-system
```

### 2. Database Setup

Open MySQL and execute:

```sql
CREATE DATABASE hotel_booking_db;
```

### 3. Backend Configuration

Navigate to the backend directory:

```bash
cd backend
```

Configure your database connection in `src/main/resources/application.properties`.

Example:

```properties
spring.application.name=hotel-booking
server.port=8080

spring.datasource.url=jdbc:mysql://localhost:3306/hotel_booking_db
spring.datasource.username=root
spring.datasource.password=${DB_PASSWORD}

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true
```

Set your MySQL password as an environment variable.

**Windows PowerShell:**

```powershell
$env:DB_PASSWORD="your_mysql_password"
```

Start the backend:

```bash
mvn clean spring-boot:run
```

Backend URL:

```text
http://localhost:8080
```

### 4. Frontend Configuration

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the frontend directory:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## API Testing

Use Postman to test the backend REST APIs.

Base URL:

```text
http://localhost:8080/api
```

Test the following functionality:

- User registration
- User authentication
- Hotel listing and search
- Room listing and availability
- Hotel and room management
- Create a booking
- View booking history
- Cancel a booking
- Admin booking management

Protected endpoints require a valid JWT access token.

## Database Tables

The application uses the following database tables:

| Table | Description |
|---|---|
| users | Stores customer and administrator details |
| hotels | Stores hotel information |
| rooms | Stores room details, prices, and availability |
| bookings | Stores customer reservations |
| payments | Stores payment information |

## Booking Status

| Status | Description |
|---|---|
| PENDING | Booking is awaiting confirmation |
| CONFIRMED | Booking is confirmed |
| CANCELLED | Booking has been cancelled |

## Security

- JWT-based authentication
- Password hashing
- Role-based access control
- Protected REST API endpoints
- Environment variables for sensitive configuration

## Future Enhancements

- Online payment gateway integration
- Email booking confirmations
- Hotel reviews and ratings
- Advanced hotel filtering
- Booking invoice generation
- Responsive mobile experience

## Author

**Yogabalan B R**

Computer Science and Engineering Student

GitHub: [@yogabalan07](https://github.com/yogabalan07)

## Repository

[StayEase – Hotel Booking Management System](https://github.com/yogabalan07/Hotel-booking-system)

---

**StayEase – Making Hotel Booking Simple and Convenient.**
