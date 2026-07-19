import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { Tag } from '../entities/tag.entity';
import { CreateSnippetDto } from '../dto/create-snippet.dto';

//////////////////////////////////////////////////////////
//////////////// Create Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class CreateSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async create(
    createSnippetDto: CreateSnippetDto,
    ownerId: string,
  ): Promise<Snippet> {
    const { tags: tagNames, ...snippetData } = createSnippetDto;

    const snippet = this.snippetRepository.create({
      ...snippetData,
      ownerId,
    });

    if (tagNames && tagNames.length > 0) {
      snippet.tags = await this.resolveTags(tagNames);
    }

    return this.snippetRepository.save(snippet);
  }

  private async resolveTags(tagNames: string[]): Promise<Tag[]> {
    const uniqueNames = [...new Set(tagNames.map((name) => name.trim()))];

    const tags: Tag[] = [];

    for (const name of uniqueNames) {
      let tag = await this.tagRepository.findOne({ where: { name } });

      if (!tag) {
        tag = this.tagRepository.create({ name });
        tag = await this.tagRepository.save(tag);
      }

      tags.push(tag);
    }

    return tags;
  }
}
