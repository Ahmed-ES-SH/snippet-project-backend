import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, EntityManager } from 'typeorm';

import { Tag } from '../entities/tag.entity';

//////////////////////////////////////////////////////////
/////////////////// Resolve Tags Service ///////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class ResolveTagsService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async resolve(tagNames: string[], manager?: EntityManager): Promise<Tag[]> {
    const uniqueNames = [
      ...new Set(tagNames.map((n) => n.trim().toLowerCase())),
    ].filter(Boolean);

    if (uniqueNames.length === 0) return [];

    const repo = manager ? manager.getRepository(Tag) : this.tagRepository;

    await repo
      .createQueryBuilder()
      .insert()
      .into(Tag)
      .values(uniqueNames.map((name) => ({ name })))
      .orIgnore()
      .execute();

    return repo.find({ where: { name: In(uniqueNames) } });
  }
}
