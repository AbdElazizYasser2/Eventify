import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { IDataLoaders } from '../dataloaders/dataloader.service';

export const Loaders = createParamDecorator(
  (_data: unknown, context: ExecutionContext): IDataLoaders =>
    GqlExecutionContext.create(context).getContext().loaders,
);
