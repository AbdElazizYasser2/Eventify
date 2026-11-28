import type { NotificationType } from '../../../generated/prisma/enums';

export interface NotifyInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: { eventId?: string; bookingId?: string };
}

export type FanoutKind = 'EVENT_CANCELLED' | 'EVENT_REMINDER';

export interface FanoutEvent {
  id: string;
  title: string;
  startDate: Date;
  timezone: string;
  cancellationReason: string | null;
}

export interface FanoutContent {
  title: string;
  message: string;
  subject: string;
  html: string;
}
