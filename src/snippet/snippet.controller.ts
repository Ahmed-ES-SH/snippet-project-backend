import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UseGuards,
  ClassSerializerInterceptor,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiCookieAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { FindSnippetsQueryDto } from './dto/find-snippets-query.dto';
import { SnippetResponseDto } from './dto/snippet-response.dto';
import { SnippetsResponseDto } from './dto/snippets-response.dto';
import { CreateSnippetService } from './services/create-snippet.service';
import { FindSnippetService } from './services/find-snippet.service';
import { UpdateSnippetService } from './services/update-snippet.service';
import { DeleteSnippetService } from './services/delete-snippet.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SnippetLoggingInterceptor } from './interceptors/snippet-logging.interceptor';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { SnippetOwnershipGuard } from './guards/snippet-ownership.guard';
import { Snippet } from './decorators/snippet.decorator';
import { Snippet as SnippetEntity } from './entities/snippet.entity';

//////////////////////////////////////////////////////////
///////////////////// Snippet Controller //////////////////////
//////////////////////////////////////////////////////////

@ApiTags('Snippets')
@ApiCookieAuth()
@UseInterceptors(ClassSerializerInterceptor, SnippetLoggingInterceptor)
@Controller('snippets')
export class SnippetController {
  constructor(
    private readonly createSnippetService: CreateSnippetService,
    private readonly findSnippetService: FindSnippetService,
    private readonly updateSnippetService: UpdateSnippetService,
    private readonly deleteSnippetService: DeleteSnippetService,
  ) {}

  //////////////////////////////////////////////////////////
  ///////////////////// POST /snippets /////////////////////
  //////////////////////////////////////////////////////////

  @UseGuards(CsrfGuard)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Create a new snippet',
    description: 'Creates a new code snippet with optional tags.',
  })
  @ApiBody({ type: CreateSnippetDto })
  @ApiResponse({
    status: 201,
    description: 'Snippet created successfully.',
    type: SnippetResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed.',
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  async create(
    @Body() createSnippetDto: CreateSnippetDto,
    @CurrentUser('id') userId: string,
  ): Promise<SnippetResponseDto> {
    return this.createSnippetService.create(createSnippetDto, userId);
  }

  //////////////////////////////////////////////////////////
  ///////////////////// GET /snippets //////////////////////
  //////////////////////////////////////////////////////////

  @Get()
  @ApiOperation({
    summary: 'List user snippets',
    description:
      'Retrieves paginated snippets owned by the authenticated user. ' +
      'The meta block includes hasNextPage and hasPreviousPage for client-side navigation.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number (min 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Items per page (1–100, default 20)',
    example: 20,
  })
  @ApiResponse({
    status: 200,
    description:
      'Paginated list of user snippets. ' +
      'meta.hasNextPage / meta.hasPreviousPage enable stable client-side paging.',
    type: SnippetsResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: FindSnippetsQueryDto,
  ): Promise<SnippetsResponseDto> {
    return this.findSnippetService.findAll(userId, query);
  }

  //////////////////////////////////////////////////////////
  //////////////// GET /snippets/:id ///////////////////////
  //////////////////////////////////////////////////////////

  @Get(':id')
  @UseGuards(SnippetOwnershipGuard)
  @ApiOperation({
    summary: 'Get snippet by ID',
    description: 'Retrieves a single snippet by its identifier.',
  })
  @ApiParam({
    name: 'id',
    description: 'Snippet UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Snippet found.',
    type: SnippetResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  @ApiResponse({
    status: 404,
    description: 'Snippet not found.',
  })
  findOne(@Snippet() snippet: SnippetEntity): SnippetResponseDto {
    return this.findSnippetService.findOne(snippet);
  }

  //////////////////////////////////////////////////////////
  //////////////// PATCH /snippets/:id /////////////////////
  //////////////////////////////////////////////////////////

  @UseGuards(CsrfGuard)
  @Patch(':id')
  @UseGuards(SnippetOwnershipGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Update snippet',
    description:
      'Updates a snippet with the provided fields. Only provided fields are updated.',
  })
  @ApiParam({
    name: 'id',
    description: 'Snippet UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiBody({ type: UpdateSnippetDto })
  @ApiResponse({
    status: 200,
    description: 'Snippet updated successfully.',
    type: SnippetResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed.',
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  @ApiResponse({
    status: 404,
    description: 'Snippet not found.',
  })
  async update(
    @Body() updateSnippetDto: UpdateSnippetDto,
    @Snippet() snippet: SnippetEntity,
  ): Promise<SnippetResponseDto> {
    return this.updateSnippetService.update(updateSnippetDto, snippet);
  }

  //////////////////////////////////////////////////////////
  //////////////// DELETE /snippets/:id ////////////////////
  //////////////////////////////////////////////////////////

  @UseGuards(CsrfGuard)
  @Delete(':id')
  @UseGuards(SnippetOwnershipGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Delete snippet',
    description: 'Permanently deletes a snippet.',
  })
  @ApiParam({
    name: 'id',
    description: 'Snippet UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Snippet deleted successfully.',
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  @ApiResponse({
    status: 404,
    description: 'Snippet not found.',
  })
  async remove(
    @Snippet() snippet: SnippetEntity,
  ): Promise<{ message: string }> {
    await this.deleteSnippetService.remove(snippet);
    return { message: 'Snippet deleted successfully' };
  }
}
