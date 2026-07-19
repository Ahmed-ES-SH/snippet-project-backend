import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { UpdateSnippetDto } from '../dto/update-snippet.dto';
import { ResolveTagsService } from './resolve-tags.service';

//////////////////////////////////////////////////////////
////////////////// Update Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class UpdateSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
    private readonly resolveTagsService: ResolveTagsService,
    private readonly dataSource: DataSource,
  ) {}

  async update(
    updateSnippetDto: UpdateSnippetDto,
    snippet: Snippet,
  ): Promise<Snippet> {
    return this.dataSource.transaction(async (manager) => {
      const { tags: tagNames, ...updateData } = updateSnippetDto;

      Object.assign(snippet, updateData);

      if (tagNames !== undefined) {
        snippet.tags = await this.resolveTagsService.resolve(tagNames, manager);
      }

      return manager.save(snippet);
    });
  }
}
