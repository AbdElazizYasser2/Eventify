import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { FavoriteDto } from './favorite.dto';

@ObjectType()
export class PaginatedFavoritesDto extends Paginated(FavoriteDto) {}
