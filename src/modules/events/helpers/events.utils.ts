import { NON_NULLABLE_FIELDS } from './events.constants';

export function stripNullRequired<T extends object>(dto: T): T {
  const data = { ...dto } as Record<string, unknown>;

  for (const key of NON_NULLABLE_FIELDS) {
    if (data[key] === null) {
      delete data[key];
    }
  }

  return data as T;
}
