import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
//////////////// Delete Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class DeleteSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async remove(id: string, ownerId: string): Promise<void> {
    const snippet = await this.snippetRepository.findOne({
      where: { id, ownerId },
    });

    if (!snippet) {
      throw new NotFoundException('Snippet not found');
    }

    await this.snippetRepository.remove(snippet);
  }
}
