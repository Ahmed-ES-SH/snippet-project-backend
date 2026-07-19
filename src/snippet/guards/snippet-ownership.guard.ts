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
//////////////// Snippet Ownership Guard ///////////////////
//////////////////////////////////////////////////////////

interface AuthenticatedRequest {
  user: { id: string };
  params: { id: string };
  snippet?: Snippet;
}

@Injectable()
export class SnippetOwnershipGuard implements CanActivate {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const { user, params } = request;

    if (!user || !params.id) {
      throw new NotFoundException('Snippet not found');
    }

    const snippet = await this.snippetRepository.findOne({
      where: { id: params.id, ownerId: user.id },
      relations: { tags: true },
    });

    if (!snippet) {
      throw new NotFoundException('Snippet not found');
    }

    request.snippet = snippet;

    return true;
  }
}
