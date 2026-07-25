import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { Tag } from '../entities/tag.entity';
import { UpdateSnippetDto } from '../dto/update-snippet.dto';

//////////////////////////////////////////////////////////
//////////////// Update Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class UpdateSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async update(
    id: string,
    ownerId: string,
    updateSnippetDto: UpdateSnippetDto,
  ): Promise<Snippet> {
    const snippet = await this.snippetRepository.findOne({
      where: { id, ownerId },
      relations: { tags: true },
    });

    if (!snippet) {
      throw new NotFoundException('Snippet not found');
    }

    const { tags: tagNames, ...updateData } = updateSnippetDto;

    Object.assign(snippet, updateData);

    if (tagNames !== undefined) {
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
