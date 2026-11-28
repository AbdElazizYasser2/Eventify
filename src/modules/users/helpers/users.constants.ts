export const VERIFICATION_TTL_SECONDS = 24 * 60 * 60;
export const VERIFICATION_TOKEN_PATTERN = /^[0-9a-f]{64}$/i;

export const USER_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  avatar: true,
  bio: true,
  timezone: true,
  role: true,
  status: true,
  emailVerifiedAt: true,
  phoneVerifiedAt: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;
