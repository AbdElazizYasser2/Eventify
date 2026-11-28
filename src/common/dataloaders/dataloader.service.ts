import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { createUserLoader } from './loaders/user.loader';

export interface IDataLoaders {
  userLoader: ReturnType<typeof createUserLoader>;
}

@Injectable()
export class DataLoaderService {
  constructor(private readonly prisma: PrismaService) {}

  createLoaders(): IDataLoaders {
    return {
      userLoader: createUserLoader(this.prisma),
    };
  }
}
