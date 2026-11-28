import { Field, ID, ObjectType } from '@nestjs/graphql';
import { OrganizerStatus } from '../../../generated/prisma/enums';

@ObjectType()
export class OrganizerDto {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  userId: string;

  @Field()
  companyName: string;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => String, { nullable: true })
  website?: string | null;

  @Field(() => String, { nullable: true })
  logo?: string | null;

  @Field(() => String, { nullable: true })
  phone?: string | null;

  @Field(() => String, { nullable: true })
  address?: string | null;

  @Field(() => OrganizerStatus)
  status: OrganizerStatus;

  @Field(() => Date, { nullable: true })
  approvedAt?: Date | null;

  @Field(() => String, { nullable: true })
  rejectionReason?: string | null;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
