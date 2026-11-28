import { Injectable, Logger } from '@nestjs/common';
import {
  COMPLETE_BATCH_SIZE,
  MAX_BATCHES_PER_SWEEP,
  STALE_TICKETS_BATCH_SIZE,
} from './event-lifecycle.constants';
import { EventLifecycleRepository } from './event-lifecycle.repository';

@Injectable()
export class EventLifecycleService {
  private readonly logger = new Logger(EventLifecycleService.name);

  constructor(private readonly repository: EventLifecycleRepository) {}

  async sweep(): Promise<void> {
    const completed = await this.completeEnded();
    const staleExpired = await this.expireStaleTickets();

    if (completed.events > 0 || staleExpired > 0) {
      this.logger.log(
        `Completed ${completed.events} events, expired ${completed.tickets + staleExpired} tickets`,
      );
    }
  }

  private async completeEnded(): Promise<{ events: number; tickets: number }> {
    let events = 0;
    let tickets = 0;

    for (let batch = 0; batch < MAX_BATCHES_PER_SWEEP; batch++) {
      const ids = await this.repository.findEndedIds(
        new Date(),
        COMPLETE_BATCH_SIZE,
      );

      if (ids.length === 0) {
        break;
      }

      let progressed = 0;

      for (const { id } of ids) {
        try {
          const result = await this.repository.complete(id);

          if (result) {
            events++;
            tickets += result.expiredTickets;
          }

          progressed++;
        } catch (err) {
          this.logger.error(`Failed to complete event ${id}`, err);
        }
      }

      if (progressed === 0 || ids.length < COMPLETE_BATCH_SIZE) {
        break;
      }
    }

    return { events, tickets };
  }

  private async expireStaleTickets(): Promise<number> {
    const eventIds = await this.repository.findEventIdsWithStaleTickets(
      STALE_TICKETS_BATCH_SIZE,
    );

    let expired = 0;

    for (const eventId of eventIds) {
      try {
        expired += await this.repository.expireTickets(eventId);
      } catch (err) {
        this.logger.error(`Failed to expire tickets of event ${eventId}`, err);
      }
    }

    return expired;
  }
}
