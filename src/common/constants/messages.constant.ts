export const AuthMessages = {
  EMAIL_ALREADY_REGISTERED: 'Email is already registered',
  EMAIL_OR_PHONE_ALREADY_REGISTERED: 'Email or phone is already registered',

  ACCOUNT_CREATED: 'Account created successfully',

  INVALID_CREDENTIALS: 'Invalid email or password',
  ACCOUNT_INACTIVE: 'Your account is inactive',
  LOGIN_SUCCESS: 'Login successful',

  LOGOUT_SUCCESS: 'Logged out successfully',

  WELCOME_EMAIL_QUEUE_FAILED: 'Failed to queue welcome email',

  INVALID_OR_EXPIRED_TOKEN: 'Invalid or expired token',
  MISSING_TOKEN: 'Missing token',
  TOKEN_REVOKED: 'Token revoked',

  USER_NOT_AUTHENTICATED: 'User is not authenticated',
  INSUFFICIENT_PERMISSIONS: 'You do not have permission',

  DATABASE_ERROR: 'Database error',
  RESOURCE_NOT_FOUND: 'Resource not found',
  RESOURCE_EXISTS: 'Resource already exists',
  RELATED_RESOURCE: 'Related resource does not exist',
} as const;

export const CategoryMessages = {
  NOT_FOUND: 'Category not found',
  ALREADY_EXISTS: 'A category with this name already exists',
  IN_USE: 'Category is used by venues or events. Deactivate it instead',
  CREATED: 'Category created successfully',
  DELETED: 'Category deleted successfully',
} as const;

export const OrganizerMessages = {
  NOT_FOUND: 'Organizer not found',
  PROFILE_NOT_FOUND: 'You do not have an organizer profile',
  ALREADY_APPLIED: 'You already have an organizer application',
  INVALID_STATUS: 'This action is not allowed for the current status',
  APPLIED: 'Your application has been submitted',
} as const;

export const VenueMessages = {
  NOT_FOUND: 'Venue not found',
  ORGANIZER_NOT_APPROVED:
    'Your organizer account must be approved to manage venues',
  NOT_OWNER: 'You can only manage your own venues',
  IN_USE: 'Venue is used by events. Deactivate it instead',
  SLUG_CONFLICT: 'Could not generate a unique venue URL, please try again',
  DELETED: 'Venue deleted successfully',
} as const;

export const EventMessages = {
  NOT_FOUND: 'Event not found',
  NOT_OWNER: 'You can only manage your own events',
  ORGANIZER_NOT_APPROVED:
    'Your organizer account must be approved to manage events',
  INVALID_STATUS: 'This action is not allowed for the current event status',
  NOT_EDITABLE: 'Only draft or published events can be edited',
  FIELDS_LOCKED:
    'After publishing, only description, summary, cover image and images can be edited',
  INVALID_DATE_RANGE: 'End date must be after start date',
  START_IN_PAST: 'Start date must be in the future',
  REGISTRATION_RANGE: 'Registration must open before it closes',
  REGISTRATION_AFTER_END:
    'Registration must open and close before the event ends',
  INVALID_FILTER_RANGE: 'startFrom must be before startTo',
  CAPACITY_EXCEEDS_VENUE: 'Max attendees cannot exceed the venue capacity',
  VENUE_INACTIVE: 'The venue is not active',
  CATEGORY_INACTIVE: 'The category is not active',
  NO_TICKET_TYPES: 'Add at least one active ticket type first',
  EVENT_ENDED: 'The event has already ended',
  STATE_CHANGED:
    'The event was changed by someone else, please reload and try again',
  SLUG_CONFLICT: 'Could not generate a unique event URL, please try again',
  TICKETS_EXCEED_CAPACITY:
    'Total ticket quantity exceeds the event capacity. Reduce ticket quantities first',
  DELETED: 'Event deleted successfully',
} as const;

export const TicketTypeMessages = {
  NOT_FOUND: 'Ticket type not found',
  LOCKED:
    'Ticket types can only be changed while the event is a draft or published',
  TOO_MANY: 'An event can have at most 20 ticket types',
  EXCEEDS_CAPACITY: 'Total ticket quantity cannot exceed the event capacity',
  BELOW_SOLD:
    'Quantity cannot be lower than the number of tickets already sold',
  LAST_ACTIVE: 'A published event must keep at least one active ticket type',
  HAS_SALES: 'This ticket type has sales. Deactivate it instead',
  IN_USE: 'This ticket type is used by bookings. Deactivate it instead',
  INVALID_SALE_WINDOW: 'Sale start must be before sale end',
  SALE_END_IN_PAST: 'Sale end must be in the future',
  DELETED: 'Ticket type deleted successfully',
} as const;

export const BookingMessages = {
  NOT_FOUND: 'Booking not found',
  EVENT_UNAVAILABLE: 'This event is not available for booking',
  EVENT_ENDED: 'The event has already ended',
  REGISTRATION_CLOSED: 'Registration is not open for this event',
  OWN_EVENT: 'You cannot book tickets for your own event',
  TICKET_TYPE_INVALID: 'One or more ticket types are invalid for this event',
  NOT_ON_SALE: 'One or more ticket types are not on sale right now',
  SOLD_OUT: 'Not enough tickets available',
  TOO_MANY_PENDING:
    'You have too many unpaid bookings for this event. Complete or cancel them first',
  MAX_PER_TYPE: 'You can book at most 10 tickets per ticket type',
  MAX_PER_BOOKING: 'You can book at most 20 tickets per booking',
  NOT_PENDING: 'This action is only available for unpaid bookings',
  ACCOUNT_INACTIVE: 'Your account is not active',
} as const;

export const PaymentMessages = {
  BOOKING_NOT_FOUND: 'Booking not found',
  NOT_PAYABLE: 'This booking cannot be paid',
  EXPIRING: 'This booking is about to expire, please book again',
  TOO_MANY_ATTEMPTS: 'Too many payment attempts for this booking',
  ACCOUNT_INACTIVE: 'Your account is not active',
  GATEWAY_UNAVAILABLE:
    'Payment service is temporarily unavailable, please try again',
} as const;

export const TicketMessages = {
  NOT_FOUND: 'Ticket not found',
  NOT_VALID: 'Only valid tickets can be edited',
  NOTHING_TO_UPDATE: 'Nothing to update',
  EVENT_ENDED: 'The event has already ended',
  EVENT_NOT_ACTIVE: 'This event is not active',
  BOOKING_NOT_CONFIRMED:
    'This ticket belongs to a booking that is not confirmed',
  CHECKIN_TOO_EARLY: 'Check-in is not open yet',
  ALREADY_USED: 'This ticket was already used',
  TICKET_CANCELLED: 'This ticket was cancelled',
  TICKET_EXPIRED: 'This ticket has expired',
} as const;

export const NotificationMessages = {
  NOT_FOUND: 'Notification not found',
  DELETED: 'Notification deleted successfully',
} as const;

export const ReviewMessages = {
  NOT_FOUND: 'Review not found',
  EVENT_UNAVAILABLE: 'This event is not available for reviews',
  EVENT_NOT_ENDED: 'You can review an event after it ends',
  WINDOW_CLOSED: 'The review period for this event has ended',
  NOT_ATTENDED: 'Only attendees who checked in can review this event',
  ACCOUNT_INACTIVE: 'Your account is not active',
  ALREADY_REVIEWED: 'You have already reviewed this event',
  NOTHING_TO_UPDATE: 'Nothing to update',
  DELETED: 'Review deleted successfully',
} as const;

export const FavoriteMessages = {
  ACCOUNT_INACTIVE: 'Your account is not active',
  LIMIT_REACHED: 'You can save up to 500 favorite events',
} as const;

export const UserMessages = {
  NOT_FOUND: 'User not found',
  ACCOUNT_INACTIVE: 'Your account is not active',
  NOTHING_TO_UPDATE: 'Nothing to update',
  PHONE_TAKEN: 'This phone number is already in use',
  WRONG_PASSWORD: 'Password is incorrect',
  SAME_PASSWORD: 'New password must be different from the current password',
  PASSWORD_CHANGED: 'Password changed successfully',
  EMAIL_ALREADY_VERIFIED: 'Your email is already verified',
  VERIFICATION_SENT: 'Verification email sent',
  VERIFICATION_UNAVAILABLE:
    'Could not send the verification email, please try again',
  EMAIL_VERIFIED: 'Email verified successfully',
  INVALID_VERIFICATION: 'Invalid or expired verification link',
  HAS_ACTIVE_BOOKINGS:
    'You have active bookings or pending refunds. Cancel them or wait until they finish before deleting your account',
  HAS_ACTIVE_EVENTS:
    'You have active or pending events. Cancel them or wait until they finish before deleting your account',
  ACCOUNT_DELETED: 'Your account has been deleted',
  CANNOT_MODIFY_SELF: 'You cannot change your own status',
  CANNOT_MODIFY_ADMIN: 'You cannot change the status of another admin',
} as const;

export const AdminMessages = {
  INVALID_DAYS: 'days must be between 1 and 365',
  INVALID_RANGE: 'The start date must be before the end date',
  RANGE_TOO_LARGE: 'The selected date range is too large for this grouping',
  PAYMENT_NOT_FOUND: 'Payment not found',
} as const;
