import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdminMessages } from '../../../common/constants/messages.constant';
import { AdminRepository } from '../admin.repository';
import { RevenueGroupBy, RevenueQueryDto } from '../dtos/revenue.dto';
import {
  DAY_MS,
  DEFAULT_TIMEZONE,
  MAX_DAILY_RANGE_DAYS,
  MAX_MONTHLY_RANGE_DAYS,
} from '../helpers/admin.constants';
import { round2 } from '../helpers/admin.utils';

interface Bucket {
  period: string;
  currency: string;
  gross: number;
  refunded: number;
  paymentsCount: number;
}

@Injectable()
export class AdminRevenueService {
  constructor(
    private readonly repository: AdminRepository,
    private readonly config: ConfigService,
  ) {}

  async series(query: RevenueQueryDto) {
    const groupBy = query.groupBy ?? RevenueGroupBy.DAY;

    if (query.from >= query.to) {
      throw new BadRequestException(AdminMessages.INVALID_RANGE);
    }

    const spanDays = (query.to.getTime() - query.from.getTime()) / DAY_MS;
    const maxDays =
      groupBy === RevenueGroupBy.MONTH
        ? MAX_MONTHLY_RANGE_DAYS
        : MAX_DAILY_RANGE_DAYS;

    if (spanDays > maxDays) {
      throw new BadRequestException(AdminMessages.RANGE_TOO_LARGE);
    }

    const timezone = this.config.get<string>('APP_TIMEZONE', DEFAULT_TIMEZONE);

    const { paid, refunded } = await this.repository.revenueSeries(
      groupBy === RevenueGroupBy.MONTH ? 'month' : 'day',
      timezone,
      query.from,
      query.to,
    );

    const buckets = new Map<string, Bucket>();

    const bucketFor = (period: string, currency: string): Bucket => {
      const key = `${period}|${currency}`;
      let bucket = buckets.get(key);

      if (!bucket) {
        bucket = { period, currency, gross: 0, refunded: 0, paymentsCount: 0 };
        buckets.set(key, bucket);
      }

      return bucket;
    };

    for (const row of paid) {
      const bucket = bucketFor(row.period, row.currency);
      bucket.gross = row.total;
      bucket.paymentsCount = row.count;
    }

    for (const row of refunded) {
      bucketFor(row.period, row.currency).refunded = row.total;
    }

    return [...buckets.values()]
      .sort(
        (a, b) =>
          a.period.localeCompare(b.period) ||
          a.currency.localeCompare(b.currency),
      )
      .map((bucket) => ({
        period: bucket.period,
        currency: bucket.currency,
        gross: round2(bucket.gross),
        refunded: round2(bucket.refunded),
        net: round2(bucket.gross - bucket.refunded),
        paymentsCount: bucket.paymentsCount,
      }));
  }
}
