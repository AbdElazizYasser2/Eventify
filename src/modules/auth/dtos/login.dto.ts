import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString } from 'class-validator';
import { CheckEmail } from '../../../common/dtos/check-email.dto';

@InputType()
export class LoginDto extends CheckEmail {
  @Field()
  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  password: string;
}
