# Eventify - Database Documentation

## 1. Database Overview

Eventify uses PostgreSQL as its primary relational database.

Prisma ORM is used to interact with the database, manage database models, execute queries, and handle schema migrations.

### Database Stack

- **Database:** PostgreSQL
- **ORM:** Prisma 7
- **Database Adapter:** `@prisma/adapter-pg`
- **PostgreSQL Driver:** `pg`

---

## 2. Database Configuration

The database connection is configured using environment variables.

Add the following variable to your `.env` file:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE_NAME"
```

Example for local development:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/eventify"
```

Replace the credentials and database details with your actual configuration.

---

## 3. Prisma Setup

### Generate Prisma Client

After installing dependencies, generate the Prisma Client:

```bash
npx prisma generate
```

### Database Migrations

Create and apply a migration during development:

```bash
npx prisma migrate dev --name init
```

Apply existing migrations:

```bash
npx prisma migrate deploy
```

### Open Prisma Studio

To inspect and manage database records:

```bash
npx prisma studio
```

---

## 4. Database Schema

Prisma models define the database structure.

The schema is maintained in:

```text
prisma/
└── schema.prisma
```

Each Prisma model represents a database entity.

Example:

```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

---

## 5. Database Migrations

Migrations are used to track and apply database structure changes.

| Command                     | Description                             |
| --------------------------- | --------------------------------------- |
| `npx prisma migrate dev`    | Create and apply development migrations |
| `npx prisma migrate deploy` | Apply pending production migrations     |
| `npx prisma migrate status` | Check migration status                  |
| `npx prisma migrate reset`  | Reset the development database          |
| `npx prisma generate`       | Generate Prisma Client                  |

**Important:** Never use `migrate reset` in production because it deletes database data.

---

## 6. Database Development Workflow

Follow this workflow whenever the database structure changes:

1. Update the Prisma schema.
2. Create a migration.
3. Apply the migration to the development database.
4. Generate Prisma Client if needed.
5. Update the corresponding application services.
6. Test database operations.

Example:

```bash
npx prisma migrate dev --name add_user_profile
npx prisma generate
```

---

## 7. Production Database

Before deploying Eventify:

- Configure production database credentials.
- Use a secure database connection.
- Run pending migrations using `prisma migrate deploy`.
- Never expose database credentials.
- Configure automated database backups.
- Monitor database performance and connections.

---

## 8. Database Security

- Use environment variables for database credentials.
- Never commit `.env` files.
- Validate incoming data before database operations.
- Use Prisma queries safely.
- Apply appropriate database constraints.
- Restrict production database access.

---

## 9. Useful Commands

```bash
# Generate Prisma Client
npx prisma generate

# Create a development migration
npx prisma migrate dev --name migration_name

# Apply production migrations
npx prisma migrate deploy

# Check migration status
npx prisma migrate status

# Open Prisma Studio
npx prisma studio
```
