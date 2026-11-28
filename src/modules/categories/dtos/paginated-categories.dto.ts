import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { CategoryDto } from './category.dto';

@ObjectType()
export class PaginatedCategoriesDto extends Paginated(CategoryDto) {}
