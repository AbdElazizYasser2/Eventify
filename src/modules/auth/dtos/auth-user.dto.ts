import { Field, ID, ObjectType } from '@nestjs/graphql';
import { UserRole, UserStatus } from '../../../generated/prisma/enums';

@ObjectType()
export class AuthUserDto {
  @Field(() => ID)
  id: string;

  @Field()
  firstName: string;

  @Field()
  lastName: string;

  @Field()
  email: string;

  @Field(() => UserRole)
  role: UserRole;

  @Field(() => UserStatus)
  status: UserStatus;
}
