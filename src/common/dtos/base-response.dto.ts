import { Field, Int, ObjectType } from '@nestjs/graphql';
import { Expose } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';

@ObjectType({ isAbstract: true })
export class BaseResponse {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @Expose()
  message?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  @Expose()
  success?: boolean;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @Expose()
  timestamp?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Expose()
  statusCode?: number;
}
