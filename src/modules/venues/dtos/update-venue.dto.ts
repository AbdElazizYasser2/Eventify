import { InputType, PartialType } from '@nestjs/graphql';
import { CreateVenueDto } from './create-venue.dto';

@InputType()
export class UpdateVenueDto extends PartialType(CreateVenueDto) {}
