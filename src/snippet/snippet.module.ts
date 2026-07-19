import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Snippet } from './entities/snippet.entity';
import { Tag } from './entities/tag.entity';
import { SnippetController } from './snippet.controller';
import { CreateSnippetService } from './services/create-snippet.service';
import { FindSnippetService } from './services/find-snippet.service';
import { UpdateSnippetService } from './services/update-snippet.service';
import { DeleteSnippetService } from './services/delete-snippet.service';
import { SnippetOwnershipGuard } from './guards/snippet-ownership.guard';
import { SnippetLoggingInterceptor } from './interceptors/snippet-logging.interceptor';

//////////////////////////////////////////////////////////
/////////////////// Snippet Module ///////////////////////
//////////////////////////////////////////////////////////

@Module({
  imports: [TypeOrmModule.forFeature([Snippet, Tag])],
  controllers: [SnippetController],
  providers: [
    CreateSnippetService,
    FindSnippetService,
    UpdateSnippetService,
    DeleteSnippetService,
    SnippetOwnershipGuard,
    SnippetLoggingInterceptor,
  ],
  exports: [
    CreateSnippetService,
    FindSnippetService,
    UpdateSnippetService,
    DeleteSnippetService,
    SnippetOwnershipGuard,
    SnippetLoggingInterceptor,
  ],
})
export class SnippetModule {}
