import { Field, InputType } from '@nestjs/graphql';
import { IsBoolean, IsOptional } from 'class-validator';

@InputType()
export class FavoritesFilterDto {
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  upcomingOnly?: boolean;
}
