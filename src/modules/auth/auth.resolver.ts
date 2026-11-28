import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { Throttle } from '@nestjs/throttler';

import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  CurrentToken,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';

import { AuthService } from './auth.service';

import { AuthResponseDto } from './dtos/auth-response.dto';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => AuthResponseDto)
  async register(@Args('input') input: RegisterDto): Promise<AuthResponseDto> {
    return this.authService.register(input);
  }

  @Mutation(() => AuthResponseDto)
  @Throttle({ short: { ttl: 60000, limit: 5 } })
  async login(@Args('input') input: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(input);
  }

  @Mutation(() => String)
  @Throttle({ short: { ttl: 60000, limit: 3 } })
  async forgotPassword(@Args('email') email: string): Promise<string> {
    return this.authService.forgotPassword(email);
  }

  @Mutation(() => String)
  @Throttle({ short: { ttl: 60000, limit: 5 } })
  async resetPassword(
    @Args('token') token: string,
    @Args('newPassword') newPassword: string,
  ): Promise<string> {
    return this.authService.resetPassword(token, newPassword);
  }

  @Mutation(() => String)
  @Auth()
  async logout(
    @CurrentToken() token: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<string> {
    return this.authService.logout(token, user.id);
  }
}
