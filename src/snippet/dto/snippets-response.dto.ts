import { ApiProperty } from '@nestjs/swagger';
import { SnippetResponseDto } from './snippet-response.dto';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto';

//////////////////////////////////////////////////////////
///////////////// Snippets Response DTO ////////////////////
//////////////////////////////////////////////////////////

export class SnippetsResponseDto {
  @ApiProperty({
    description: 'Array of snippet objects',
    type: [SnippetResponseDto],
  })
  data: SnippetResponseDto[];

  @ApiProperty({
    description: 'Pagination metadata',
    type: PaginationMetaDto,
  })
  meta: PaginationMetaDto;
}
