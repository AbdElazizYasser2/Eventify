# Eventify – System Architecture

## 1. Overview

Eventify is a backend application built with **NestJS** and **TypeScript**.

The application follows a modular architecture to organize features, separate responsibilities, and make the codebase easier to maintain, test, and extend.

### Technology Stack

- **Framework:** NestJS
- **Language:** TypeScript
- **API:** GraphQL
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Cache:** Redis
- **Background Jobs:** BullMQ
- **Authentication:** JWT
- **Validation:** class-validator
- **Email Service:** Nodemailer
- **Rate Limiting:** NestJS Throttler
- **Testing:** Jest

---

## 2. Project Architecture

The application is organized around feature modules and shared infrastructure.

Each module is responsible for a specific business domain or technical concern.

### Main Architectural Layers

| Layer                 | Responsibility                               |
| --------------------- | -------------------------------------------- |
| Module                | Groups related functionality                 |
| Resolver / Controller | Handles incoming API requests                |
| Service               | Contains business logic                      |
| DTO                   | Defines and validates input data             |
| Prisma                | Handles database operations                  |
| Guard                 | Handles authentication and authorization     |
| Interceptor           | Handles request/response processing          |
| Filter                | Handles exceptions                           |
| Common                | Contains shared utilities and infrastructure |

---

## 3. Request Lifecycle

A typical request follows this flow:

1. Client sends a GraphQL request.
2. GraphQL Resolver receives the request.
3. Guards check authentication and authorization when required.
4. Pipes validate and transform incoming data.
5. Service executes the business logic.
6. Prisma communicates with PostgreSQL.
7. The service returns the result.
8. Resolver returns the response to the client.

---

## 4. Database Architecture

Eventify uses PostgreSQL as its primary relational database.

Prisma is used as the ORM to interact with the database.

Responsibilities include:

- Defining database models and relations.
- Executing database queries.
- Managing schema changes through migrations.
- Generating Prisma Client.
- Maintaining database consistency.

For more details, see [database.md](./database.md).

---

## 5. Caching Architecture

Redis is used as an in-memory data store for caching.

Caching can help:

- Reduce repeated database queries.
- Improve response times.
- Store temporary application data.
- Reduce database load.

Cache invalidation should be handled whenever the underlying data changes.

---

## 6. Background Jobs Architecture

BullMQ is used to manage background jobs through Redis.

Background processing can handle tasks that should not block the main API request, such as:

- Sending welcome emails.
- Processing notifications.
- Handling scheduled tasks.
- Executing other time-consuming operations.

A typical workflow:

1. A service adds a job to a queue.
2. Redis stores the queued job.
3. A worker processes the job.
4. The worker performs the required operation.
5. The job is marked as completed or failed.

---

## 7. Authentication and Security

The application uses JWT-based authentication.

Security mechanisms include:

- Password hashing using bcrypt.
- JWT token verification.
- Input validation.
- Authorization guards.
- Rate limiting using NestJS Throttler.
- Environment variables for sensitive configuration.

---

## 8. Error Handling

The application should use centralized exception handling to provide consistent API errors.

Responsibilities include:

- Handling validation errors.
- Handling authentication and authorization errors.
- Handling database errors.
- Logging unexpected exceptions.
- Avoiding exposure of sensitive internal information.

---

## 9. Configuration Management

Application configuration should be managed through environment variables.

Examples include:

- Database connection settings.
- JWT secrets and expiration settings.
- Redis connection settings.
- SMTP credentials.
- Application environment.

Sensitive values must never be committed to version control.

---

## 10. Scalability Considerations

The architecture can be extended to support higher traffic through:

- Redis caching.
- Background job processing.
- Database indexing and query optimization.
- Rate limiting.
- Horizontal application scaling.
- Shared Redis storage for distributed application instances.
- Database connection management.

These are architectural capabilities and considerations; they should only be considered implemented when the corresponding configuration and code are present.

---

## 11. Related Documentation

- [Setup Guide](./setup.md)
- [Database Documentation](./database.md)
