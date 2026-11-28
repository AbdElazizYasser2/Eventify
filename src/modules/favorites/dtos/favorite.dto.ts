import { Field, ID, ObjectType } from '@nestjs/graphql';
import { EventDto } from '../../events/dtos/event.dto';

@ObjectType()
export class FavoriteDto {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  eventId: string;

  @Field(() => Date)
  createdAt: Date;

  @Field(() => EventDto)
  event: EventDto;
}
