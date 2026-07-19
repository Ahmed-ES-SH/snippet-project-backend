import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
////////////// Snippet Ownership Guard ///////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class SnippetOwnershipGuard implements CanActivate {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const snippetId = request.params.id;

    if (!user || !snippetId) {
      throw new NotFoundException('Snippet not found');
    }

    const snippet = await this.snippetRepository.findOne({
      where: { id: snippetId, ownerId: user.id },
    });

    if (!snippet) {
      throw new NotFoundException('Snippet not found');
    }

    request.snippet = snippet;

    return true;
  }
}
