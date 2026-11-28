import {
  Field,
  Float,
  InputType,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { IsDate, IsEnum, IsOptional } from 'class-validator';

export enum RevenueGroupBy {
  DAY = 'DAY',
  MONTH = 'MONTH',
}

registerEnumType(RevenueGroupBy, { name: 'RevenueGroupBy' });

@InputType()
export class RevenueQueryDto {
  @Field(() => Date)
  @IsDate()
  from: Date;

  @Field(() => Date)
  @IsDate()
  to: Date;

  @Field(() => RevenueGroupBy, { nullable: true })
  @IsOptional()
  @IsEnum(RevenueGroupBy)
  groupBy?: RevenueGroupBy;
}

@ObjectType()
export class RevenuePointDto {
  @Field()
  period: string;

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
