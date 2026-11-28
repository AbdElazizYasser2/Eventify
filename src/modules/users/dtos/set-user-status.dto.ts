import { Field, InputType } from '@nestjs/graphql';
import { IsIn } from 'class-validator';
import { UserStatus } from '../../../generated/prisma/enums';

@InputType()
export class SetUserStatusDto {
  @Field(() => UserStatus)
  @IsIn([UserStatus.ACTIVE, UserStatus.SUSPENDED])
  status: UserStatus;
}
