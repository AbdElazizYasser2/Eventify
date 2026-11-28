import { registerEnumType } from '@nestjs/graphql';
import {
  BookingStatus,
  EventStatus,
  EventVisibility,
  NotificationType,
  OrganizerStatus,
  PaymentMethod,
  PaymentStatus,
  TicketStatus,
  TransactionStatus,
  UserRole,
  UserStatus,
} from '../../generated/prisma/enums';

registerEnumType(UserRole, { name: 'UserRole' });
registerEnumType(UserStatus, { name: 'UserStatus' });
registerEnumType(OrganizerStatus, { name: 'OrganizerStatus' });
registerEnumType(EventStatus, { name: 'EventStatus' });
registerEnumType(EventVisibility, { name: 'EventVisibility' });
registerEnumType(BookingStatus, { name: 'BookingStatus' });
registerEnumType(PaymentStatus, { name: 'PaymentStatus' });
registerEnumType(PaymentMethod, { name: 'PaymentMethod' });
registerEnumType(TransactionStatus, { name: 'TransactionStatus' });
registerEnumType(TicketStatus, { name: 'TicketStatus' });
registerEnumType(NotificationType, { name: 'NotificationType' });
