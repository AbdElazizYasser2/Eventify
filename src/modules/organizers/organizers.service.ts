import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { OrganizerMessages } from '../../common/constants/messages.constant';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import {
  buildPaginatedResult,
  getSkipTake,
} from '../../common/utils/pagination.util';

import { OrganizerStatus } from '../../generated/prisma/enums';

import { organizerApprovedTemplate } from '../../infrastructure/mails/templates/organizer-approved.template';
import { organizerRejectedTemplate } from '../../infrastructure/mails/templates/organizer-rejected.template';

import { SendEmailProducer } from '../../infrastructure/queues/send-email.producer';
import { SendEmailJob } from '../../infrastructure/queues/send-email.queue';

import { ApplyOrganizerDto } from './dtos/apply-organizer.dto';
import { UpdateOrganizerDto } from './dtos/update-organizer.dto';
import { OrganizersRepository } from './organizers.repository';

function hasPrismaCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === code
  );
}

@Injectable()
export class OrganizersService {
  private readonly logger = new Logger(OrganizersService.name);

  constructor(
    private readonly organizersRepository: OrganizersRepository,
    private readonly emailProducer: SendEmailProducer,
  ) {}

  async apply(userId: string, dto: ApplyOrganizerDto) {
    const existing = await this.organizersRepository.findByUserId(userId);

    if (existing) {
      if (existing.status !== OrganizerStatus.REJECTED) {
        throw new ConflictException(OrganizerMessages.ALREADY_APPLIED);
      }

      return this.organizersRepository.update(existing.id, {
        ...dto,
        status: OrganizerStatus.PENDING,
        rejectionReason: null,
      });
    }

    try {
      return await this.organizersRepository.create({ userId, ...dto });
    } catch (error) {
      if (hasPrismaCode(error, 'P2002')) {
        throw new ConflictException(OrganizerMessages.ALREADY_APPLIED);
      }
      throw error;
    }
  }

  findMine(userId: string) {
    return this.organizersRepository.findByUserId(userId);
  }

  async updateMine(userId: string, dto: UpdateOrganizerDto) {
    const organizer = await this.organizersRepository.findByUserId(userId);

    if (!organizer) {
      throw new NotFoundException(OrganizerMessages.PROFILE_NOT_FOUND);
    }

    return this.organizersRepository.update(organizer.id, dto);
  }

  async findAll(pagination: PaginationParams, status?: OrganizerStatus) {
    const where = status ? { status } : {};

    const [items, total] = await Promise.all([
      this.organizersRepository.findMany({
        where,
        ...getSkipTake(pagination),
      }),
      this.organizersRepository.count(where),
    ]);

    return buildPaginatedResult(items, total, pagination);
  }

  async approve(id: string) {
    const organizer = await this.getOrThrow(id);

    if (organizer.status === OrganizerStatus.APPROVED) {
      throw new ConflictException(OrganizerMessages.INVALID_STATUS);
    }

    const updated = await this.organizersRepository.approve(
      organizer.id,
      organizer.userId,
    );

    await this.queueEmail(
      SendEmailJob.ORGANIZER_APPROVED,
      organizer.user.email,
      'Your organizer application was approved',
      organizerApprovedTemplate(
        organizer.user.firstName,
        organizer.companyName,
      ),
    );

    return updated;
  }

  async reject(id: string, reason: string) {
    const organizer = await this.getOrThrow(id);

    if (organizer.status !== OrganizerStatus.PENDING) {
      throw new ConflictException(OrganizerMessages.INVALID_STATUS);
    }

    const updated = await this.organizersRepository.revoke(
      organizer.id,
      organizer.userId,
      'REJECTED',
      reason,
    );

    await this.queueEmail(
      SendEmailJob.ORGANIZER_REJECTED,
      organizer.user.email,
      'Update on your organizer application',
      organizerRejectedTemplate(
        organizer.user.firstName,
        organizer.companyName,
        reason,
      ),
    );

    return updated;
  }

  async suspend(id: string) {
    const organizer = await this.getOrThrow(id);

    if (organizer.status !== OrganizerStatus.APPROVED) {
      throw new ConflictException(OrganizerMessages.INVALID_STATUS);
    }

    return this.organizersRepository.revoke(
      organizer.id,
      organizer.userId,
      'SUSPENDED',
      null,
    );
  }

  private async getOrThrow(id: string) {
    const organizer = await this.organizersRepository.findById(id);

    if (!organizer) {
      throw new NotFoundException(OrganizerMessages.NOT_FOUND);
    }

    return organizer;
  }

  private async queueEmail(
    job: SendEmailJob,
    to: string,
    subject: string,
    html: string,
  ): Promise<void> {
    try {
      await this.emailProducer.send(job, { to, subject, html });
    } catch (err) {
      this.logger.error(`Failed to queue ${job} email`, err);
    }
  }
}
