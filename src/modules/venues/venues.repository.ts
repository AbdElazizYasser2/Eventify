import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class VenuesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(params: {
    where: Prisma.VenueWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.venue.findMany({
      ...params,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  count(where: Prisma.VenueWhereInput) {
    return this.prisma.venue.count({ where });
  }

  findById(id: string) {
    return this.prisma.venue.findUnique({ where: { id } });
  }

  create(data: Prisma.VenueUncheckedCreateInput) {
    return this.prisma.venue.create({ data });
  }

  update(id: string, data: Prisma.VenueUncheckedUpdateInput) {
    return this.prisma.venue.update({ where: { id }, data });
  }

  delete(id: string) {
    return this.prisma.venue.delete({ where: { id } });
  }
}
