import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class VenueDto {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  organizerId: string;

  @Field(() => ID)
  categoryId: string;

  @Field()
  name: string;

  @Field()
  slug: string;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field()
  address: string;

  @Field()
  city: string;

  @Field()
  country: string;

  @Field(() => Float, { nullable: true })
  latitude?: number | null;

  @Field(() => Float, { nullable: true })
  longitude?: number | null;

  @Field(() => Int)
  capacity: number;

  @Field(() => [String])
  images: string[];

  @Field()
  timezone: string;

  @Field()
  isActive: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
