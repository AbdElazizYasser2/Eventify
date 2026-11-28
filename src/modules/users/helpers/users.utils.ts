import type { UserRecord } from './users.types';

export function toUserView(user: UserRecord) {
  return { ...user, emailVerified: user.emailVerifiedAt !== null };
}
