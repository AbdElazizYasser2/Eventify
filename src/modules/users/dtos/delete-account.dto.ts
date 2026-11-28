import { Field, InputType } from '@nestjs/graphql';
import { IsString, MaxLength, MinLength } from 'class-validator';

@InputType()
export class DeleteAccountDto {
  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password: string;
}
