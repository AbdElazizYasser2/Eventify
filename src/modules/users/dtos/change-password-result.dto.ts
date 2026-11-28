import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from '../../../common/dtos/base-response.dto';

@ObjectType()
export class ChangePasswordResultDto extends BaseResponse {
  @Field()
  accessToken: string;
}
