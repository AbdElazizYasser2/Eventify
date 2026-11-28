# Eventify – API Documentation

## 1. Overview

Eventify provides a GraphQL API built with NestJS and Apollo Server.

The API allows clients to communicate with the backend through GraphQL queries and mutations.

### API Information

| Property       | Value         |
| -------------- | ------------- |
| API Type       | GraphQL       |
| Framework      | NestJS        |
| GraphQL Server | Apollo Server |
| Database       | PostgreSQL    |
| ORM            | Prisma        |
| Data Format    | JSON          |

---

## 2. GraphQL Endpoint

The GraphQL endpoint is:

```http
POST /graphql
```

The endpoint URL depends on the configured application host and port.

Example local URL:

```text
http://localhost:3000/graphql
```

---

## 3. Request Format

GraphQL requests are sent as HTTP POST requests with a JSON body.

Example:

```json
{
  "query": "query { __typename }"
}
```

A request can contain:

- `query`: The GraphQL operation.
- `variables`: Optional variables used by the operation.
- `operationName`: Optional operation name.

---

## 4. Authentication

Protected operations require a valid JWT access token.

Include the token in the HTTP Authorization header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Authentication Flow

1. User submits login credentials.
2. Backend validates the credentials.
3. Password is verified using bcrypt.
4. Backend generates a JWT token.
5. Client stores the token securely.
6. Client sends the token with protected requests.
7. Authentication guards verify the token.

The exact token response structure depends on the authentication implementation.

---

## 5. GraphQL Operations

GraphQL operations are divided into two main categories:

### Queries

Queries are used to retrieve data without modifying application state.

Examples of possible operations:

- Get the current user.
- Get user profile information.
- Get available events.
- Get event details.
- Search for events.

### Mutations

Mutations are used to create, update, or delete data.

Examples of possible operations:

- Register a new user.
- Login.
- Update user profile.
- Create an event.
- Update an event.
- Delete an event.
- Book a ticket.

> These are examples of potential Eventify operations, not a confirmed list of implemented operations.

---

## 6. Variables Example

GraphQL variables help separate input data from the operation itself.

Example:

```graphql
query GetUser($id: ID!) {
  user(id: $id) {
    id
    username
    email
  }
}
```

Variables:

```json
{
  "id": "USER_ID"
}
```

The actual query and field names must match the generated GraphQL schema.

---

## 7. Validation

Input validation is handled using:

- `class-validator`
- `class-transformer`
- NestJS validation mechanisms

Validation may include:

- Required fields.
- String and number validation.
- Email format.
- Password requirements.
- Input length restrictions.
- Custom business rules.

Invalid inputs should return meaningful validation errors.

---

## 8. Error Handling

GraphQL errors are returned in the `errors` property of the response.

Example:

```json
{
  "errors": [
    {
      "message": "Invalid email or password",
      "extensions": {
        "code": "UNAUTHENTICATED"
      }
    }
  ]
}
```

Common error categories:

| Error                 | Description                       |
| --------------------- | --------------------------------- |
| BAD_USER_INPUT        | Invalid input data                |
| UNAUTHENTICATED       | Authentication is required        |
| FORBIDDEN             | User does not have permission     |
| NOT_FOUND             | Requested resource does not exist |
| INTERNAL_SERVER_ERROR | Unexpected server error           |

Actual error codes depend on the application's exception handling and GraphQL configuration.

---

## 9. Rate Limiting

The application uses NestJS Throttler to help protect API endpoints from excessive requests.

Rate limits should be documented according to the actual configured throttler profile and applied guards.

---

## 10. Testing the API

You can test GraphQL operations using:

- Apollo Sandbox, if enabled.
- Postman.
- Insomnia.
- GraphQL Playground, if enabled in the application.

For authenticated operations, include the Authorization header.

---

## 11. API Schema

The GraphQL schema defines:

- Object Types.
- Input Types.
- Queries.
- Mutations.
- Enums.
- Custom Scalars.

The generated schema file is configured in the GraphQL module.

For this project, the configured schema output path is:

```text
src/schema.gql
```

---

## 12. Related Documentation

- [Setup Guide](./setup.md)
- [Database Documentation](./database.md)
- [System Architecture](./architecture.md)
