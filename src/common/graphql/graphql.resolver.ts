import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
export class GraphqlResolver {
  @Query(() => String, { name: 'healthCheck' })
  healthCheck(): string {
    return 'Eventify API is running';
  }
}
