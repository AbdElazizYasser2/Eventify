import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { OrganizerStatus, UserRole } from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

const WITH_USER = {
  user: { select: { id: true, email: true, firstName: true } },
} as const;

@Injectable()
export class OrganizersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string) {
    return this.prisma.organizer.findUnique({ where: { userId } });
  }

  findById(id: string) {
    return this.prisma.organizer.findUnique({
      where: { id },
      include: WITH_USER,
    });
  }

  findMany(params: {
    where: Prisma.OrganizerWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.organizer.findMany({
      ...params,
      orderBy: { createdAt: 'desc' },
    });
  }

  count(where: Prisma.OrganizerWhereInput) {
    return this.prisma.organizer.count({ where });
  }

  create(data: Prisma.OrganizerUncheckedCreateInput) {
    return this.prisma.organizer.create({ data });
  }

  update(id: string, data: Prisma.OrganizerUncheckedUpdateInput) {
    return this.prisma.organizer.update({ where: { id }, data });
  }

  approve(id: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const organizer = await tx.organizer.update({
        where: { id },
        data: {
          status: OrganizerStatus.APPROVED,
          approvedAt: new Date(),
          rejectionReason: null,
        },
      });

      await tx.user.updateMany({
        where: { id: userId, role: UserRole.USER },
        data: { role: UserRole.ORGANIZER },
      });

      return organizer;
    });
  }

  revoke(
    id: string,
    userId: string,
    status: 'REJECTED' | 'SUSPENDED',
    rejectionReason: string | null,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const organizer = await tx.organizer.update({
        where: { id },
        data: { status, rejectionReason, approvedAt: null },
      });

      await tx.user.updateMany({
        where: { id: userId, role: UserRole.ORGANIZER },
        data: { role: UserRole.USER },
      });

      return organizer;
    });
  }
}
