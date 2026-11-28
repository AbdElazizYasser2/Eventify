import type { EventsRepository } from '../events.repository';

export type PlainEvent = NonNullable<
  Awaited<ReturnType<EventsRepository['findById']>>
>;

export type WorkflowEvent = NonNullable<
  Awaited<ReturnType<EventsRepository['findForWorkflow']>>
>;

export interface Schedule {
  startDate: Date;
  endDate: Date;
  registrationOpensAt: Date | null;
  registrationClosesAt: Date | null;
}
