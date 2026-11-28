import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import type { Request, Response } from 'express';
import { join } from 'path';
import { DataLoaderModule } from '../../common/dataloaders/dataloader.module';
import { DataLoaderService } from '../../common/dataloaders/dataloader.service';
import { GraphqlResolver } from './graphql.resolver';

@Module({
  imports: [
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [DataLoaderModule],
      inject: [ConfigService, DataLoaderService],
      useFactory: (config: ConfigService, loaderService: DataLoaderService) => {
        const isProd = config.get<string>('NODE_ENV') === 'production';

        return {
          autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
          sortSchema: true,
          introspection: !isProd,
          context: ({ req, res }: { req: Request; res: Response }) => ({
            req,
            res,
            loaders: loaderService.createLoaders(),
          }),
        };
      },
    }),
  ],
  providers: [GraphqlResolver],
})
export class GraphqlModule {}
