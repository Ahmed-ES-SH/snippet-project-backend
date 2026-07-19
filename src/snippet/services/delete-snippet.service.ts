import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
////////////////// Delete Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class DeleteSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async remove(snippet: Snippet): Promise<void> {
    const result = await this.snippetRepository.delete({
      id: snippet.id,
      ownerId: snippet.ownerId,
    });

    if (result.affected === 0) {
      throw new NotFoundException('Snippet not found');
    }
  }
}
