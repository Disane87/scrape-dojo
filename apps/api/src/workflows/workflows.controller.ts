import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { getAllActionMetadata } from '../action-handler/_decorators/action.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserEntity, UserRole } from '../auth/entities/user.entity';
import { workflowSchema } from './workflow-schema';
import { WorkflowDefinition } from './workflow.types';
import { SaveOptions, WorkflowsService } from './workflows.service';

type SaveBody = SaveOptions & { definition: WorkflowDefinition };

/** Workflows can read secrets and open any page, so only admins change them */
export function assertCanEdit(user: UserEntity | null): void {
  // Ohne Anmeldung (SCRAPE_DOJO_AUTH_ENABLED=false) gibt es keine Benutzer
  if (user && user.role !== UserRole.ADMIN) {
    throw new ForbiddenException('Only admins can change workflows.');
  }
}

@ApiTags('workflows')
@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflows: WorkflowsService) {}

  @Get()
  @ApiOperation({ summary: 'List all workflows' })
  list() {
    return this.workflows.list();
  }

  @Get('actions')
  @ApiOperation({ summary: 'All actions with their parameters' })
  actions() {
    return Object.values(getAllActionMetadata());
  }

  @Get('schema')
  @ApiOperation({ summary: 'JSON schema of a workflow' })
  schema() {
    return workflowSchema('workflow');
  }

  @Post('validate')
  @HttpCode(200)
  @ApiOperation({ summary: 'Check a workflow without saving it' })
  async validate(@Body() body: { definition: unknown }) {
    const issues = await this.workflows.validate(body?.definition);
    return { valid: !issues.some((i) => i.severity === 'error'), issues };
  }

  @Post()
  @ApiOperation({ summary: 'Create a workflow' })
  create(@Body() body: SaveBody, @CurrentUser() user: UserEntity | null) {
    assertCanEdit(user);
    return this.workflows.create(body?.definition, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Read a workflow as it is stored' })
  get(@Param('id') id: string) {
    return this.workflows.get(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Change a workflow, comments in the file remain' })
  update(
    @Param('id') id: string,
    @Body() body: SaveBody,
    @CurrentUser() user: UserEntity | null,
  ) {
    assertCanEdit(user);
    return this.workflows.update(id, body?.definition, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a workflow' })
  remove(@Param('id') id: string, @CurrentUser() user: UserEntity | null) {
    assertCanEdit(user);
    return this.workflows.remove(id);
  }

  @Post(':id/runs')
  @HttpCode(202)
  @ApiOperation({ summary: 'Start a run without waiting for it' })
  async start(
    @Param('id') id: string,
    @Body() body?: { variables?: Record<string, unknown> },
  ) {
    const { runId } = await this.workflows.start(id, body?.variables);
    return { runId };
  }

  @Get(':id/runs/:runId')
  @ApiOperation({ summary: 'Status, errors and results of a run' })
  getRun(@Param('runId') runId: string) {
    return this.workflows.getRun(runId);
  }
}
