import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

@InputType()
export class RefreshTokenDto {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  refreshToken: string;
}
