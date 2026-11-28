import { Field, InputType } from '@nestjs/graphql';
import { IsEnum, IsOptional } from 'class-validator';
import { OrganizerStatus } from '../../../generated/prisma/enums';

@InputType()
export class OrganizersFilterDto {
  @Field(() => OrganizerStatus, { nullable: true })
  @IsOptional()
  @IsEnum(OrganizerStatus)
  status?: OrganizerStatus;
}
