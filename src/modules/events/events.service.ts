import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import { EventStatus } from '../../generated/prisma/enums';
import { CreateEventDto } from './dtos/create-event.dto';
import { EventsFilterDto } from './dtos/events-filter.dto';
import { UpdateEventDto } from './dtos/update-event.dto';
import { EventsAccessService } from './services/events-access.service';
import { EventsManagementService } from './services/events-management.service';
import { EventsQueryService } from './services/events-query.service';
import { EventsWorkflowService } from './services/events-workflow.service';

@Injectable()
export class EventsService {
  constructor(
    private readonly queries: EventsQueryService,
    private readonly management: EventsManagementService,
    private readonly workflow: EventsWorkflowService,
    private readonly access: EventsAccessService,
  ) {}

  findAll(pagination: PaginationParams, filter?: EventsFilterDto) {
    return this.queries.findAll(pagination, filter);
  }

  findOne(id: string) {
    return this.queries.findOne(id);
  }

  findMyEvents(
    userId: string,
    pagination: PaginationParams,
    status?: EventStatus,
  ) {
    return this.queries.findMyEvents(userId, pagination, status);
  }

  findMyEvent(userId: string, id: string) {
    return this.queries.findMyEvent(userId, id);
  }

  create(userId: string, dto: CreateEventDto) {
    return this.management.create(userId, dto);
  }

  update(userId: string, id: string, dto: UpdateEventDto) {
    return this.management.update(userId, id, dto);
  }

  submit(userId: string, id: string) {
    return this.workflow.submit(userId, id);
  }

  withdraw(userId: string, id: string) {
    return this.workflow.withdraw(userId, id);
  }

  cancel(user: AuthenticatedUser, id: string, reason: string) {
    return this.workflow.cancel(user, id, reason);
  }

  remove(user: AuthenticatedUser, id: string) {
    return this.management.remove(user, id);
  }

  findAllForAdmin(pagination: PaginationParams, status?: EventStatus) {
    return this.queries.findAllForAdmin(pagination, status);
  }

  approve(id: string) {
    return this.workflow.approve(id);
  }

  reject(id: string, reason: string) {
    return this.workflow.reject(id, reason);
  }

  async getForManagement(user: AuthenticatedUser, id: string) {
    const event = await this.access.getOrThrow(id);
    await this.access.assertCanManage(user, event.organizerId);

    return event;
  }

  async getForOrganizerEdit(userId: string, id: string) {
    const organizer = await this.access.requireApprovedOrganizer(userId);
    const event = await this.access.getOrThrow(id);
    this.access.assertOwnership(event.organizerId, organizer.id);

    return event;
  }
}
