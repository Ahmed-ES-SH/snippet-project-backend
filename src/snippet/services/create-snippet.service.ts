import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { CreateSnippetDto } from '../dto/create-snippet.dto';
import { ResolveTagsService } from './resolve-tags.service';

//////////////////////////////////////////////////////////
////////////////// Create Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class CreateSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
    private readonly resolveTagsService: ResolveTagsService,
    private readonly dataSource: DataSource,
  ) {}

  async create(
    createSnippetDto: CreateSnippetDto,
    ownerId: string,
  ): Promise<Snippet> {
    return this.dataSource.transaction(async (manager) => {
      const { tags: tagNames, ...snippetData } = createSnippetDto;

      const snippet = manager.create(Snippet, {
        ...snippetData,
        ownerId,
      });

      if (tagNames && tagNames.length > 0) {
        snippet.tags = await this.resolveTagsService.resolve(tagNames, manager);
      }

      return manager.save(snippet);
    });
  }
}
