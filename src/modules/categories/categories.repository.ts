import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(params: {
    where: Prisma.CategoryWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.category.findMany({
      ...params,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  count(where: Prisma.CategoryWhereInput) {
    return this.prisma.category.count({ where });
  }

  findById(id: string) {
    return this.prisma.category.findUnique({ where: { id } });
  }

  create(data: Prisma.CategoryCreateInput) {
    return this.prisma.category.create({ data });
  }

  update(id: string, data: Prisma.CategoryUpdateInput) {
    return this.prisma.category.update({ where: { id }, data });
  }

  delete(id: string) {
    return this.prisma.category.delete({ where: { id } });
  }
}
