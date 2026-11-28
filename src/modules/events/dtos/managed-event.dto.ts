import { Field, ObjectType } from '@nestjs/graphql';
import { EventDto } from './event.dto';

@ObjectType()
export class ManagedEventDto extends EventDto {
  @Field(() => String, { nullable: true })
  rejectionReason?: string | null;
}
