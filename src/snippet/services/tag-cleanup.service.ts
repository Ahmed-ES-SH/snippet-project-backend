import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron } from '@nestjs/schedule';

import { Tag } from '../entities/tag.entity';

//////////////////////////////////////////////////////////
////////////////// Tag Cleanup Service /////////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class TagCleanupService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  @Cron('0 3 * * *')
  async pruneOrphanedTags(): Promise<void> {
    await this.tagRepository
      .createQueryBuilder('tag')
      .leftJoin('tag.snippets', 'snippet')
      .where('snippet.id IS NULL')
      .delete()
      .execute();
  }
}
