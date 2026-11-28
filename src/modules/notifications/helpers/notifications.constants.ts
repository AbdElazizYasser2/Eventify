export const NOTIFICATIONS_QUEUE = 'notifications';

export enum NotificationJob {
  EVENT_CANCELLED = 'event-cancelled',
  EVENT_REMINDER = 'event-reminder',
  REMINDER_SWEEP = 'reminder-sweep',
  CLEANUP = 'cleanup',
}

export const REMINDER_SWEEP_ID = 'notifications-reminder-sweep';
export const CLEANUP_ID = 'notifications-cleanup';

export const HOUR_MS = 60 * 60 * 1000;
export const REMINDER_SWEEP_EVERY_MS = HOUR_MS;
export const CLEANUP_EVERY_MS = 24 * HOUR_MS;
export const REMINDER_WINDOW_MS = 24 * HOUR_MS;

export const FANOUT_BATCH_SIZE = 200;
export const MAX_EVENTS_PER_SWEEP = 200;

export const READ_RETENTION_DAYS = 90;
export const MAX_RETENTION_DAYS = 180;

export const TITLE_MAX = 200;
export const MESSAGE_MAX = 1000;
