import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { AuthTokenService } from '../../modules/auth/services/auth-token.service';
import { AuthMessages } from '../constants/messages.constant';

interface JwtPayload {
  id: string;
  email: string;
  iat?: number;
}

@Injectable()
export class GqlAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly authTokenService: AuthTokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const ctx = GqlExecutionContext.create(context).getContext();
    const req = ctx.req;

    const header: string | undefined = req.headers?.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) throw new UnauthorizedException(AuthMessages.MISSING_TOKEN);

    if (await this.authTokenService.isRevoked(token)) {
      throw new UnauthorizedException(AuthMessages.TOKEN_REVOKED);
    }

    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException(AuthMessages.INVALID_OR_EXPIRED_TOKEN);
    }

    if (
      await this.authTokenService.isIssuedBeforeCutoff(payload.id, payload.iat)
    ) {
      throw new UnauthorizedException(AuthMessages.TOKEN_REVOKED);
    }

    req.user = { id: payload.id, email: payload.email };
    req.token = token;

    return true;
  }
}
