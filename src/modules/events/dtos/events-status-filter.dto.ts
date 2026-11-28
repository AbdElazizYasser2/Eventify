import { Field, InputType } from '@nestjs/graphql';
import { IsEnum, IsOptional } from 'class-validator';
import { EventStatus } from '../../../generated/prisma/enums';

@InputType()
export class EventsStatusFilterDto {
  @Field(() => EventStatus, { nullable: true })
  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;
}
