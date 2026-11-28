import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CategoryMessages } from '../../common/constants/messages.constant';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import { RedisService } from '../../infrastructure/cache/redis.service';

import {
  buildPaginatedResult,
  getSkipTake,
} from '../../common/utils/pagination.util';
import { slugify } from '../../common/utils/slug.util';

import { CategoriesRepository } from './categories.repository';
import { CreateCategoryDto } from './dtos/create-category.dto';
import { UpdateCategoryDto } from './dtos/update-category.dto';

const CACHE_TTL_SECONDS = 3600;
const VERSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const VERSION_KEY = 'categories:version';

function hasPrismaCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === code
  );
}

@Injectable()
export class CategoriesService {
  constructor(
    private readonly categoriesRepository: CategoriesRepository,
    private readonly redisService: RedisService,
  ) {}

  async findAll(pagination: PaginationParams) {
    const key = await this.listKey(pagination);

    const cached =
      await this.redisService.get<
        ReturnType<typeof buildPaginatedResult<unknown>>
      >(key);

    if (cached) {
      return cached;
    }

    const where = { isActive: true };

    const [items, total] = await Promise.all([
      this.categoriesRepository.findMany({
        where,
        ...getSkipTake(pagination),
      }),
      this.categoriesRepository.count(where),
    ]);

    const result = buildPaginatedResult(items, total, pagination);

    await this.redisService.set(key, result, CACHE_TTL_SECONDS);

    return result;
  }

  async findOne(id: string) {
    const category = await this.categoriesRepository.findById(id);

    if (!category || !category.isActive) {
      throw new NotFoundException(CategoryMessages.NOT_FOUND);
    }

    return category;
  }

  async create(dto: CreateCategoryDto) {
    try {
      const category = await this.categoriesRepository.create({
        ...dto,
        slug: slugify(dto.name),
      });

      await this.invalidateCache();

      return category;
    } catch (error) {
      if (hasPrismaCode(error, 'P2002')) {
        throw new ConflictException(CategoryMessages.ALREADY_EXISTS);
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateCategoryDto) {
    await this.ensureExists(id);

    try {
      const category = await this.categoriesRepository.update(id, {
        ...dto,
        ...(dto.name ? { slug: slugify(dto.name) } : {}),
      });

      await this.invalidateCache();

      return category;
    } catch (error) {
      if (hasPrismaCode(error, 'P2002')) {
        throw new ConflictException(CategoryMessages.ALREADY_EXISTS);
      }
      throw error;
    }
  }

  async remove(id: string): Promise<string> {
    await this.ensureExists(id);

    try {
      await this.categoriesRepository.delete(id);
    } catch (error) {
      if (hasPrismaCode(error, 'P2003')) {
        throw new ConflictException(CategoryMessages.IN_USE);
      }
      throw error;
    }

    await this.invalidateCache();

    return CategoryMessages.DELETED;
  }

  private async ensureExists(id: string) {
    const category = await this.categoriesRepository.findById(id);

    if (!category) {
      throw new NotFoundException(CategoryMessages.NOT_FOUND);
    }
  }

  private async getVersion(): Promise<number> {
    return (await this.redisService.get<number>(VERSION_KEY)) ?? 1;
  }

  private async listKey(pagination: PaginationParams): Promise<string> {
    const version = await this.getVersion();

    return `categories:list:v${version}:${pagination.page}:${pagination.limit}`;
  }

  private async invalidateCache(): Promise<void> {
    const version = await this.getVersion();

    await this.redisService.set(VERSION_KEY, version + 1, VERSION_TTL_SECONDS);
  }
}
