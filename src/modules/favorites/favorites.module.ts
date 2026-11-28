import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { EventsModule } from '../events/events.module';
import { FavoritesRepository } from './favorites.repository';
import { FavoritesResolver } from './favorites.resolver';
import { FavoritesService } from './favorites.service';
import { FavoritesManagementService } from './services/favorites-management.service';
import { FavoritesQueryService } from './services/favorites-query.service';

@Module({
  imports: [AuthModule, PrismaModule, EventsModule],
  providers: [
    FavoritesResolver,
    FavoritesService,
    FavoritesRepository,
    FavoritesQueryService,
    FavoritesManagementService,
  ],
  exports: [FavoritesService],
})
export class FavoritesModule {}
