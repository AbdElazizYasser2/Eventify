export const EVENT_LIFECYCLE_QUEUE = 'event-lifecycle';
export const LIFECYCLE_SWEEP_ID = 'event-lifecycle-sweep';
export const LIFECYCLE_SWEEP_EVERY_MS = 5 * 60_000;

export const COMPLETE_BATCH_SIZE = 100;
export const MAX_BATCHES_PER_SWEEP = 10;
export const STALE_TICKETS_BATCH_SIZE = 50;

export enum EventLifecycleJob {
  SWEEP = 'sweep',
}
