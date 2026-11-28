import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import 'dotenv/config';
import { slugify } from '../common/utils/slug.util';
import { PrismaClient } from '../generated/prisma/client';
import {
  EventStatus,
  EventVisibility,
  OrganizerStatus,
  UserRole,
  UserStatus,
} from '../generated/prisma/enums';

const BCRYPT_ROUNDS = 12;
const DAY_MS = 24 * 60 * 60 * 1000;

const CATEGORIES = [
  'Music',
  'Conferences',
  'Sports',
  'Arts & Theatre',
  'Food & Drink',
  'Technology',
  'Business',
  'Education',
  'Charity',
  'Festivals',
  'Comedy',
];

function required(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
}

function assertStrongEnough(password: string, isProd: boolean) {
  const minLength = isProd ? 12 : 8;

  if (
    password.length < minLength ||
    password.length > 72 ||
    !/[A-Za-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    throw new Error(
      `SEED_ADMIN_PASSWORD must be ${minLength}-72 characters and contain a letter and a number`,
    );
  }
}

async function seedAdmin(prisma: PrismaClient, isProd: boolean) {
  const email = required('SEED_ADMIN_EMAIL').toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    if (
      existing.role !== UserRole.ADMIN ||
      existing.status !== UserStatus.ACTIVE
    ) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: UserRole.ADMIN, status: UserStatus.ACTIVE },
      });
      console.log(`Admin ${email} already existed, promoted and activated`);
    } else {
      console.log(`Admin ${email} already exists`);
    }
    return;
  }

  const password = required('SEED_ADMIN_PASSWORD');
  assertStrongEnough(password, isProd);

  await prisma.user.create({
    data: {
      firstName: process.env.SEED_ADMIN_FIRST_NAME?.trim() || 'Admin',
      lastName: process.env.SEED_ADMIN_LAST_NAME?.trim() || 'User',
      email,
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  console.log(`Admin ${email} created`);
}

async function seedCategories(prisma: PrismaClient) {
  for (const [index, name] of CATEGORIES.entries()) {
    await prisma.category.upsert({
      where: { slug: slugify(name) },
      update: {},
      create: { name, slug: slugify(name), sortOrder: index },
    });
  }

  console.log(`${CATEGORIES.length} categories ensured`);
}

async function seedDemo(prisma: PrismaClient) {
  const passwordHash = await bcrypt.hash(
    process.env.SEED_DEMO_PASSWORD?.trim() || 'Demo@12345',
    BCRYPT_ROUNDS,
  );
  const now = new Date();

  const organizerUser = await prisma.user.upsert({
    where: { email: 'abdelaziz@eventify.com' },
    update: {},
    create: {
      firstName: 'Abdelaziz',
      lastName: 'Yasser',
      email: 'abdelaziz@eventify.com',
      passwordHash,
      role: UserRole.ORGANIZER,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
    },
  });

  await prisma.user.upsert({
    where: { email: 'ahmed@eventify.test' },
    update: {},
    create: {
      firstName: 'Ahmed',
      lastName: 'Mohamed',
      email: 'ahmed@eventify.test',
      passwordHash,
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
    },
  });

  const organizer = await prisma.organizer.upsert({
    where: { userId: organizerUser.id },
    update: {},
    create: {
      userId: organizerUser.id,
      companyName: 'AY Events',
      description: 'Professional event organizer based in Cairo, Egypt.',
      status: OrganizerStatus.APPROVED,
      approvedAt: now,
    },
  });

  const category = await prisma.category.findUniqueOrThrow({
    where: { slug: slugify('Music') },
  });

  const venue = await prisma.venue.upsert({
    where: { slug: 'demo-cairo-opera-house' },
    update: {},
    create: {
      organizerId: organizer.id,
      categoryId: category.id,
      name: 'Cairo Opera House',
      slug: 'demo-cairo-opera-house',
      address: 'Gezira, Zamalek',
      city: 'Cairo',
      latitude: 30.0422,
      longitude: 31.2245,
      capacity: 1200,
    },
  });

  const slug = 'demo-summer-music-night';

  if (
    await prisma.event.findUnique({ where: { slug }, select: { id: true } })
  ) {
    console.log('Demo event already exists');
    return;
  }

  const start = new Date(now.getTime() + 30 * DAY_MS);
  start.setUTCHours(18, 0, 0, 0);
  const end = new Date(start.getTime() + 5 * 60 * 60 * 1000);

  const event = await prisma.event.create({
    data: {
      organizerId: organizer.id,
      categoryId: category.id,
      venueId: venue.id,
      title: 'Summer Music Night',
      slug,
      description:
        'An open-air concert with live bands. Demo data for testing.',
      summary: 'Live bands under the stars',
      startDate: start,
      endDate: end,
      timezone: venue.timezone,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
      publishedAt: now,
      maxAttendees: 500,
    },
  });

  await prisma.ticketType.createMany({
    data: [
      {
        eventId: event.id,
        name: 'General Admission',
        price: '250.00',
        quantity: 300,
      },
      { eventId: event.id, name: 'VIP', price: '600.00', quantity: 50 },
      {
        eventId: event.id,
        name: 'Student (Free)',
        price: '0.00',
        quantity: 100,
      },
    ],
  });

  console.log(
    'Demo data created (abdelaziz@eventify.com / ahmed@eventify.test)',
  );
}

async function main() {
  const isProd = process.env.NODE_ENV === 'production';
  const demo = process.env.SEED_DEMO === 'true';

  if (demo && isProd) {
    throw new Error('SEED_DEMO is not allowed in production');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: required('DATABASE_URL') }),
  });

  try {
    await seedAdmin(prisma, isProd);
    await seedCategories(prisma);

    if (demo) {
      await seedDemo(prisma);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Seed failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
