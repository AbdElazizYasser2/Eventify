import type { Notification } from '../../../generated/prisma/client';

export function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function readString(data: unknown, key: string): string | null {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return null;
  }

  const value = (data as Record<string, unknown>)[key];

  return typeof value === 'string' ? value : null;
}

export function toNotificationView(notification: Notification) {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    isRead: notification.isRead,
    readAt: notification.readAt,
    createdAt: notification.createdAt,
    eventId: readString(notification.data, 'eventId'),
    bookingId: readString(notification.data, 'bookingId'),
  };
}
