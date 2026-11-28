import DataLoader from 'dataloader';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

export function createUserLoader(prisma: PrismaService) {
  return new DataLoader<string, any>(async (ids) => {
    const users = await prisma.user.findMany({
      where: { id: { in: [...ids] } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        status: true,
      },
    });

    const map = new Map(users.map((u) => [u.id, u]));

    return ids.map((id) => map.get(id) ?? null);
  });
}
