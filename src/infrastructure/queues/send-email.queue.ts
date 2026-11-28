export const SEND_EMAIL_QUEUE = 'send-email';

export enum SendEmailJob {
  WELCOME = 'welcome',
  RESET_PASSWORD = 'reset-password',
  EVENT_REMINDER = 'event-reminder',
  TICKET_CONFIRMATION = 'ticket-confirmation',
  ORGANIZER_APPROVED = 'organizer-approved',
  ORGANIZER_REJECTED = 'organizer-rejected',
  EVENT_APPROVED = 'event-approved',
  EVENT_REJECTED = 'event-rejected',
  BOOKING_CONFIRMED = 'booking-confirmed',
  EVENT_CANCELLED = 'event-cancelled',
  EMAIL_VERIFICATION = 'email-verification',
  PASSWORD_CHANGED = 'password-changed',
}

export interface SendEmailPayload {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}

export const sendEmailJobOptions = {
  attempts: 3,
  backoff: { type: 'exponential' as const, delay: 5000 },
  removeOnComplete: 100,
  removeOnFail: 500,
};
