import { Field, InputType } from '@nestjs/graphql';
import { IsString, MaxLength, MinLength } from 'class-validator';

@InputType()
export class RejectOrganizerDto {
  @Field()
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}
