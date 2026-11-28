# Eventify - Setup Guide

## 1. Project Overview

Eventify is a backend application built with NestJS, GraphQL, Prisma, and PostgreSQL.

### Tech Stack

- **Framework:** NestJS 12
- **Language:** TypeScript
- **API:** GraphQL
- **GraphQL Server:** Apollo Server 5
- **Database:** PostgreSQL
- **ORM:** Prisma 7
- **Cache:** Redis
- **Background Jobs:** BullMQ
- **Authentication:** JWT
- **Email Service:** Nodemailer
- **Rate Limiting:** NestJS Throttler
- **Testing:** Jest

---

## 2. Prerequisites

Make sure the following tools are installed:

- Node.js >= 22
- npm >= 10
- PostgreSQL
- Redis
- Git

Docker is recommended for running PostgreSQL and Redis locally.

---

## 3. Clone the Repository

```bash
git clone <repository-url>
cd eventify
```

---

## 4. Install Dependencies

```bash
npm install
```

---

## 5. Environment Configuration

Create a `.env` file in the project root directory.

Configure the required environment variables:

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=

JWT_SECRET=
JWT_EXPIRES_IN=

REDIS_HOST=localhost
REDIS_PORT=6379

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
```

Make sure to provide valid configuration values before starting the application.

**Important:** Never commit your `.env` file or expose sensitive credentials.

---

## 6. Database Setup

Make sure PostgreSQL is running and the database is created.

Generate Prisma Client:

```bash
npx prisma generate
```

Apply database migrations:

```bash
npx prisma migrate dev
```

---

## 7. Start Redis

Make sure Redis is running before starting the application.

You can use Docker:

```bash
docker run -d \
  --name eventify-redis \
  -p 6379:6379 \
  redis:alpine
```

---

## 8. Run the Application

### Development Mode

```bash
npm run start:dev
```

### Production Build

```bash
npm run build
npm run start:prod
```

---

## 9. API Access

GraphQL Endpoint:

```text
http://localhost:3000/graphql
```

---

## 10. Available Scripts

| Command               | Description             |
| --------------------- | ----------------------- |
| `npm run start`       | Start the application   |
| `npm run start:dev`   | Start in watch mode     |
| `npm run start:debug` | Start in debug mode     |
| `npm run build`       | Build the application   |
| `npm run start:prod`  | Run production build    |
| `npm run format`      | Format source files     |
| `npm run lint`        | Run Oxlint              |
| `npm run test`        | Run unit tests          |
| `npm run test:watch`  | Run tests in watch mode |
| `npm run test:cov`    | Run tests with coverage |
| `npm run test:e2e`    | Run end-to-end tests    |

---

## 11. Project Notes

- PostgreSQL is used as the primary database.
- Prisma handles database access and migrations.
- Redis provides caching and supports background job processing.
- BullMQ handles asynchronous background tasks.
- GraphQL is the main API interface.
