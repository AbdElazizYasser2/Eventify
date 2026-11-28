import { InputType, PartialType } from '@nestjs/graphql';
import { CreateTicketTypeDto } from './create-ticket-type.dto';

@InputType()
export class UpdateTicketTypeDto extends PartialType(CreateTicketTypeDto) {}
