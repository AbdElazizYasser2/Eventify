import { InputType, PartialType } from '@nestjs/graphql';
import { ApplyOrganizerDto } from './apply-organizer.dto';

@InputType()
export class UpdateOrganizerDto extends PartialType(ApplyOrganizerDto) {}
