import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class StatusCountDto {
  @Field()
  status: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class UsersOverviewDto {
  @Field(() => Int)
  total: number;

  @Field(() => Int)
  active: number;

  @Field(() => Int)
  suspended: number;

  @Field(() => Int)
  newInPeriod: number;
}

@ObjectType()
export class RevenueSummaryDto {
  @Field()
  currency: string;

  @Field(() => Float)
  gross: number;

  @Field(() => Float)
  refunded: number;

  @Field(() => Float)
  net: number;

  @Field(() => Int)
  paymentsCount: number;
}

@ObjectType()
export class AttentionDto {
  @Field(() => Int)
  pendingOrganizers: number;

  @Field(() => Int)
  pendingEvents: number;

  @Field(() => Int)
  paymentsNeedingRefund: number;

  @Field(() => Int)
  overdueBookings: number;
}

@ObjectType()
export class DashboardDto {
  @Field(() => Int)
  periodDays: number;

  @Field(() => Date)
  periodStart: Date;

  @Field(() => Date)
  periodEnd: Date;

  @Field(() => UsersOverviewDto)
  users: UsersOverviewDto;

  @Field(() => [StatusCountDto])
  organizers: StatusCountDto[];

  @Field(() => [StatusCountDto])
  events: StatusCountDto[];

  @Field(() => [StatusCountDto])
  bookings: StatusCountDto[];

  @Field(() => Int)
  bookingsCreatedInPeriod: number;

  @Field(() => [StatusCountDto])
  tickets: StatusCountDto[];

  @Field(() => [RevenueSummaryDto])
  revenue: RevenueSummaryDto[];

  @Field(() => AttentionDto)
  attention: AttentionDto;
}
