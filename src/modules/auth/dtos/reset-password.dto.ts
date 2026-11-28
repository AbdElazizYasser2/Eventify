import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';

@InputType()
export class ResetPasswordDto {
  @Field()
  @IsString()
  @IsNotEmpty({ message: 'Reset token is required' })
  token: string;

  @Field()
  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @Length(8, 20, {
    message: 'Password must be between 8 and 20 characters',
  })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/, {
    message:
      'Password must contain uppercase, lowercase, number, and special character',
  })
  password: string;
}
