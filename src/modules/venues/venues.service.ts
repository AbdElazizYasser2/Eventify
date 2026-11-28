import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CategoriesService } from '../categories/categories.service';
import { VenueMessages } from '../../common/constants/messages.constant';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import {
  buildPaginatedResult,
  getSkipTake,
} from '../../common/utils/pagination.util';
import { uniqueSlug } from '../../common/utils/slug.util';
import type { Prisma } from '../../generated/prisma/client';
import { OrganizerStatus, UserRole } from '../../generated/prisma/enums';
import { OrganizersService } from '../organizers/organizers.service';

import { CreateVenueDto } from './dtos/create-venue.dto';
import { UpdateVenueDto } from './dtos/update-venue.dto';
import { VenuesFilterDto } from './dtos/venues-filter.dto';
import { VenuesRepository } from './venues.repository';

const SLUG_ATTEMPTS = 3;

const NON_NULLABLE_FIELDS = [
  'categoryId',
  'name',
  'address',
  'city',
  'country',
  'capacity',
  'images',
  'timezone',
  'isActive',
] as const;

function stripNullRequired<T extends object>(dto: T): T {
  const data = { ...dto } as Record<string, unknown>;

  for (const key of NON_NULLABLE_FIELDS) {
    if (data[key] === null) {
      delete data[key];
    }
  }

  return data as T;
}

function hasPrismaCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === code
  );
}

@Injectable()
export class VenuesService {
  constructor(
    private readonly venuesRepository: VenuesRepository,
    private readonly organizersService: OrganizersService,
    private readonly categoriesService: CategoriesService,
  ) {}

  async findAll(pagination: PaginationParams, filter?: VenuesFilterDto) {
    const where: Prisma.VenueWhereInput = {
      isActive: true,
      ...(filter?.categoryId ? { categoryId: filter.categoryId } : {}),
      ...(filter?.city
        ? { city: { equals: filter.city, mode: 'insensitive' } }
        : {}),
    };

    return this.paginate(where, pagination);
  }

  async findOne(id: string) {
    const venue = await this.venuesRepository.findById(id);

    if (!venue || !venue.isActive) {
      throw new NotFoundException(VenueMessages.NOT_FOUND);
    }

    return venue;
  }

  async findUsable(id: string, organizerId: string) {
    const venue = await this.venuesRepository.findById(id);

    if (!venue || !venue.isActive) {
      throw new NotFoundException(VenueMessages.NOT_FOUND);
    }

    if (venue.organizerId !== organizerId) {
      throw new ForbiddenException(VenueMessages.NOT_OWNER);
    }

    return venue;
  }

  async findMine(userId: string, pagination: PaginationParams) {
    const organizer = await this.organizersService.findMine(userId);

    if (!organizer) {
      throw new ForbiddenException(VenueMessages.ORGANIZER_NOT_APPROVED);
    }

    return this.paginate({ organizerId: organizer.id }, pagination);
  }

  async create(userId: string, dto: CreateVenueDto) {
    const organizer = await this.organizersService.findMine(userId);

    if (!organizer || organizer.status !== OrganizerStatus.APPROVED) {
      throw new ForbiddenException(VenueMessages.ORGANIZER_NOT_APPROVED);
    }

    await this.categoriesService.findOne(dto.categoryId);

    for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt++) {
      try {
        return await this.venuesRepository.create({
          ...dto,
          organizerId: organizer.id,
          slug: uniqueSlug(dto.name),
        });
      } catch (error) {
        if (!hasPrismaCode(error, 'P2002')) {
          throw error;
        }
      }
    }

    throw new ConflictException(VenueMessages.SLUG_CONFLICT);
  }

  async update(userId: string, id: string, dto: UpdateVenueDto) {
    const venue = await this.getOrThrow(id);

    await this.assertOwner(userId, venue.organizerId);

    if (dto.categoryId && dto.categoryId !== venue.categoryId) {
      await this.categoriesService.findOne(dto.categoryId);
    }

    return this.venuesRepository.update(id, stripNullRequired(dto));
  }

  async remove(user: AuthenticatedUser, id: string): Promise<string> {
    const venue = await this.getOrThrow(id);

    if (user.role !== UserRole.ADMIN) {
      await this.assertOwner(user.id, venue.organizerId);
    }

    try {
      await this.venuesRepository.delete(id);
    } catch (error) {
      if (hasPrismaCode(error, 'P2003')) {
        throw new ConflictException(VenueMessages.IN_USE);
      }
      throw error;
    }

    return VenueMessages.DELETED;
  }

  private async paginate(
    where: Prisma.VenueWhereInput,
    pagination: PaginationParams,
  ) {
    const [items, total] = await Promise.all([
      this.venuesRepository.findMany({ where, ...getSkipTake(pagination) }),
      this.venuesRepository.count(where),
    ]);

    return buildPaginatedResult(items, total, pagination);
  }

  private async getOrThrow(id: string) {
    const venue = await this.venuesRepository.findById(id);

    if (!venue) {
      throw new NotFoundException(VenueMessages.NOT_FOUND);
    }

    return venue;
  }

  private async assertOwner(userId: string, venueOrganizerId: string) {
    const organizer = await this.organizersService.findMine(userId);

    if (!organizer || organizer.id !== venueOrganizerId) {
      throw new ForbiddenException(VenueMessages.NOT_OWNER);
    }
  }
}
