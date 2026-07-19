import { Snippet } from '../entities/snippet.entity';

export interface SnippetsResponse {
  data: Snippet[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
