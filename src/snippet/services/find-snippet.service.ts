import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
///////////////// Find Snippet Service ///////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class FindSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async findOne(id: string, ownerId: string): Promise<Snippet> {
    const snippet = await this.snippetRepository.findOne({
      where: { id, ownerId },
      relations: { tags: true },
    });

    if (!snippet) {
      throw new NotFoundException('Snippet not found');
    }

    return snippet;
  }

  async findAll(ownerId: string): Promise<Snippet[]> {
    return this.snippetRepository.find({
      where: { ownerId },
      relations: { tags: true },
      order: { createdAt: 'DESC' },
    });
  }
}
