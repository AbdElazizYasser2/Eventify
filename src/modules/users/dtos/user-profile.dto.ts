import { Field, ID, ObjectType } from '@nestjs/graphql';
import { UserRole, UserStatus } from '../../../generated/prisma/enums';

@ObjectType()
export class UserProfileDto {
  @Field(() => ID)
  id: string;

  @Field()
  firstName: string;

  @Field()
  lastName: string;

  @Field()
  email: string;

  @Field(() => String, { nullable: true })
  phone?: string | null;

  @Field(() => String, { nullable: true })
  avatar?: string | null;

  @Field(() => String, { nullable: true })
  bio?: string | null;

  @Field()
  timezone: string;

  @Field(() => UserRole)
  role: UserRole;

  @Field(() => UserStatus)
  status: UserStatus;

  @Field()
  emailVerified: boolean;

  @Field(() => Date, { nullable: true })
  emailVerifiedAt?: Date | null;

  @Field(() => Date, { nullable: true })
  phoneVerifiedAt?: Date | null;

  @Field(() => Date, { nullable: true })
  lastLoginAt?: Date | null;

  @Field(() => Date)
  createdAt: Date;
}

@ObjectType()
export class AdminUserDto extends UserProfileDto {
  @Field(() => Date)
  updatedAt: Date;
}
