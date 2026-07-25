import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Delete,
  Param,
  HttpCode,
  HttpStatus,
  UseInterceptors,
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
} from '@nestjs/swagger';

import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { SnippetResponseDto } from './dto/snippet-response.dto';
import { CreateSnippetService } from './services/create-snippet.service';
import { FindSnippetService } from './services/find-snippet.service';
import { UpdateSnippetService } from './services/update-snippet.service';
import { DeleteSnippetService } from './services/delete-snippet.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SnippetLoggingInterceptor } from './interceptors/snippet-logging.interceptor';
import { CsrfGuard } from '../auth/guards/csrf.guard';

//////////////////////////////////////////////////////////
///////////////// Snippet Controller //////////////////////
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
    description: 'Retrieves all snippets owned by the authenticated user.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of user snippets.',
    type: [SnippetResponseDto],
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  async findAll(
    @CurrentUser('id') userId: string,
  ): Promise<SnippetResponseDto[]> {
    return this.findSnippetService.findAll(userId);
  }

  //////////////////////////////////////////////////////////
  //////////////// GET /snippets/:id ///////////////////////
  //////////////////////////////////////////////////////////

  @Get(':id')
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
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ): Promise<SnippetResponseDto> {
    return this.findSnippetService.findOne(id, userId);
  }

  //////////////////////////////////////////////////////////
  //////////////// PATCH /snippets/:id /////////////////////
  //////////////////////////////////////////////////////////

  @UseGuards(CsrfGuard)
  @Patch(':id')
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
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateSnippetDto: UpdateSnippetDto,
    @CurrentUser('id') userId: string,
  ): Promise<SnippetResponseDto> {
    return this.updateSnippetService.update(id, userId, updateSnippetDto);
  }

  //////////////////////////////////////////////////////////
  //////////////// DELETE /snippets/:id ////////////////////
  //////////////////////////////////////////////////////////

  @UseGuards(CsrfGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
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
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ): Promise<{ message: string }> {
    await this.deleteSnippetService.remove(id, userId);
    return { message: 'Snippet deleted successfully' };
  }
}
