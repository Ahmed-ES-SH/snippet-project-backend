import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../snippet/entities/snippet.entity';
import { SnippetVisibilityEnum } from '../snippet/enums/snippet-visibility.enum';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { DashboardResponseDto } from './dto/dashboard-response.dto';
import { DashboardCountsDto } from './dto/dashboard-counts.dto';
import { DashboardLanguageDto } from './dto/dashboard-language.dto';
import { DashboardTagDto } from './dto/dashboard-tag.dto';
import { DashboardActivityDto } from './dto/dashboard-activity.dto';

//////////////////////////////////////////////////////////
////////////////// Dashboard Service /////////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async getDashboard(
    userId: string,
    query: DashboardQueryDto,
  ): Promise<DashboardResponseDto> {
    this.logger.log(
      `Dashboard accessed by user: ${userId} at ${new Date().toISOString()}`,
    );

    try {
      const { languagesLimit, tagsLimit, activityLimit } = query;

      const [counts, languages, tags, recentActivity] = await Promise.all([
        this.getCounts(userId),
        this.getLanguages(userId, languagesLimit),
        this.getTags(userId, tagsLimit),
        this.getRecentActivity(userId, activityLimit),
      ]);

      return { counts, languages, tags, recentActivity };
    } catch (error) {
      this.logger.error(
        `Dashboard query failed for user: ${userId}`,
        error instanceof Error ? error.stack : error,
      );
      throw error;
    }
  }

  private async getCounts(userId: string): Promise<DashboardCountsDto> {
    const [total, publicCount, privateCount, favorite] = await Promise.all([
      this.snippetRepository.count({ where: { ownerId: userId } }),
      this.snippetRepository.count({
        where: { ownerId: userId, visibility: SnippetVisibilityEnum.PUBLIC },
      }),
      this.snippetRepository.count({
        where: { ownerId: userId, visibility: SnippetVisibilityEnum.PRIVATE },
      }),
      this.snippetRepository.count({
        where: { ownerId: userId, favorite: true },
      }),
    ]);

    return { total, public: publicCount, private: privateCount, favorite };
  }

  private async getLanguages(
    userId: string,
    limit: number,
  ): Promise<DashboardLanguageDto[]> {
    const result = await this.snippetRepository
      .createQueryBuilder('snippet')
      .select('snippet.language', 'name')
      .addSelect('COUNT(*)', 'count')
      .where('snippet.ownerId = :userId', { userId })
      .andWhere('snippet.language IS NOT NULL')
      .groupBy('snippet.language')
      .orderBy('count', 'DESC')
      .addOrderBy('name', 'ASC')
      .limit(limit)
      .getRawMany<{ name: string; count: string }>();

    return result.map((item) => ({
      name: item.name,
      count: parseInt(item.count, 10),
    }));
  }

  private async getTags(
    userId: string,
    limit: number,
  ): Promise<DashboardTagDto[]> {
    const result = await this.snippetRepository
      .createQueryBuilder('snippet')
      .innerJoin('snippet.tags', 'tag')
      .select('tag.name', 'name')
      .addSelect('COUNT(*)', 'count')
      .where('snippet.ownerId = :userId', { userId })
      .groupBy('tag.name')
      .orderBy('count', 'DESC')
      .addOrderBy('name', 'ASC')
      .limit(limit)
      .getRawMany<{ name: string; count: string }>();

    return result.map((item) => ({
      name: item.name,
      count: parseInt(item.count, 10),
    }));
  }

  private async getRecentActivity(
    userId: string,
    limit: number,
  ): Promise<DashboardActivityDto[]> {
    const snippets = await this.snippetRepository.find({
      where: { ownerId: userId },
      order: { updatedAt: 'DESC', createdAt: 'DESC' },
      take: limit,
      select: {
        id: true,
        title: true,
        language: true,
        visibility: true,
        favorite: true,
        updatedAt: true,
        createdAt: true,
      },
    });

    return snippets.map((snippet) => ({
      id: snippet.id,
      title: snippet.title,
      language: snippet.language,
      visibility: snippet.visibility,
      favorite: snippet.favorite,
      updatedAt: snippet.updatedAt,
      createdAt: snippet.createdAt,
    }));
  }
}
