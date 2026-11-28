import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

@InputType()
export class BookingItemInputDto {
  @Field(() => ID)
  @IsUUID()
  ticketTypeId: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(10)
  quantity: number;
}

@InputType()
export class CreateBookingDto {
  @Field(() => [BookingItemInputDto])
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => BookingItemInputDto)
  items: BookingItemInputDto[];
}
