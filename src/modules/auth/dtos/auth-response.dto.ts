import { Field, ObjectType } from '@nestjs/graphql';

import { BaseResponse } from '../../../common/dtos/base-response.dto';
import { AuthUserDto } from './auth-user.dto';

@ObjectType()
export class AuthResponseDto extends BaseResponse {
  @Field()
  accessToken: string;

  @Field(() => AuthUserDto)
  user: AuthUserDto;
}
