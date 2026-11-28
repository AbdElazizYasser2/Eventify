import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../../common/decorators/auth.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { CategoriesService } from './categories.service';
import { CategoryDto } from './dtos/category.dto';
import { CreateCategoryDto } from './dtos/create-category.dto';
import { PaginatedCategoriesDto } from './dtos/paginated-categories.dto';
import { UpdateCategoryDto } from './dtos/update-category.dto';

@Resolver(() => CategoryDto)
export class CategoriesResolver {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Query(() => PaginatedCategoriesDto)
  categories(@Args() pagination: PaginationArgs) {
    return this.categoriesService.findAll(pagination);
  }

  @Query(() => CategoryDto)
  category(@Args('id', ParseIdPipe) id: string) {
    return this.categoriesService.findOne(id);
  }

  @Mutation(() => CategoryDto)
  @Auth(UserRole.ADMIN)
  createCategory(@Args('input') input: CreateCategoryDto) {
    return this.categoriesService.create(input);
  }

  @Mutation(() => CategoryDto)
  @Auth(UserRole.ADMIN)
  updateCategory(
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, input);
  }

  @Mutation(() => String)
  @Auth(UserRole.ADMIN)
  deleteCategory(@Args('id', ParseIdPipe) id: string) {
    return this.categoriesService.remove(id);
  }
}
