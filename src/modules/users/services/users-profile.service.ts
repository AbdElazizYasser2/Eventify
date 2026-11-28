import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserMessages } from '../../../common/constants/messages.constant';
import { hasPrismaCode } from '../../../common/utils/prisma-error.util';
import type { Prisma } from '../../../generated/prisma/client';
import { UpdateProfileDto } from '../dtos/update-profile.dto';
import { toUserView } from '../helpers/users.utils';
import { UsersRepository } from '../users.repository';

@Injectable()
export class UsersProfileService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async getMe(userId: string) {
    const user = await this.usersRepository.findProfile(userId);

    if (!user) {
      throw new NotFoundException(UserMessages.NOT_FOUND);
    }

    return toUserView(user);
  }

  async update(userId: string, dto: UpdateProfileDto) {
    const current = await this.usersRepository.findProfile(userId);

    if (!current) {
      throw new NotFoundException(UserMessages.NOT_FOUND);
    }

    const data: Prisma.UserUpdateInput = {};

    if (dto.firstName != null) data.firstName = dto.firstName;
    if (dto.lastName != null) data.lastName = dto.lastName;
    if (dto.timezone != null) data.timezone = dto.timezone;

    if (dto.avatar !== undefined) data.avatar = dto.avatar;
    if (dto.bio !== undefined) data.bio = dto.bio?.trim() || null;

    if (dto.phone !== undefined && dto.phone !== current.phone) {
      data.phone = dto.phone;
      data.phoneVerifiedAt = null;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(UserMessages.NOTHING_TO_UPDATE);
    }

    try {
      return toUserView(await this.usersRepository.update(userId, data));
    } catch (error) {
      if (hasPrismaCode(error, 'P2002')) {
        throw new ConflictException(UserMessages.PHONE_TAKEN);
      }
      if (hasPrismaCode(error, 'P2025')) {
        throw new NotFoundException(UserMessages.NOT_FOUND);
      }
      throw error;
    }
  }
}
