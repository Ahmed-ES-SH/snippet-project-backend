import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { FindSnippetsQueryDto } from '../dto/find-snippets-query.dto';
import { SnippetsResponse } from '../interfaces/snippets-response.interface';

//////////////////////////////////////////////////////////
/////////////////// Find Snippet Service ///////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class FindSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  findOne(snippet: Snippet): Snippet {
    return snippet;
  }

  //////////////////////////////////////////////////////////
  // NOTE: When spec 002's QueryBuilder path is active with
  // leftJoin('snippet.tags'), total MUST be computed as a
  // DISTINCT snippet-id count to avoid tag-join inflation.
  // skip/take must be the final step after all andWhere/sort.
  //////////////////////////////////////////////////////////

  async findAll(
    ownerId: string,
    query: FindSnippetsQueryDto,
  ): Promise<SnippetsResponse> {
    const { page, limit, sortBy, sortOrder } = query;

    const order: FindOptionsOrder<Snippet> = {
      [sortBy]: sortOrder,
    };

    const [data, total] = await this.snippetRepository.findAndCount({
      where: { ownerId },
      relations: { tags: true },
      order,
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }
}
