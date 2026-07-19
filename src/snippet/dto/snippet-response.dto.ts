import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';
import { TagResponseDto } from './tag-response.dto';

//////////////////////////////////////////////////////////
//////////////// Snippet Response DTO ////////////////////
//////////////////////////////////////////////////////////

export class SnippetResponseDto {
  @ApiProperty({
    description: 'Snippet identifier',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  id: string;

  @ApiProperty({
    description: 'Snippet title',
    example: 'Hello World',
  })
  title: string;

  @ApiPropertyOptional({
    description: 'Snippet description',
    example: 'A simple hello world program',
  })
  description: string | null;

  @ApiProperty({
    description: 'Snippet source code',
    example: 'console.log("Hello, World!");',
  })
  sourceCode: string;

  @ApiPropertyOptional({
    description: 'Programming language',
    example: 'TypeScript',
  })
  language: string | null;

  @ApiProperty({
    description: 'Snippet visibility',
    enum: SnippetVisibilityEnum,
    example: SnippetVisibilityEnum.PRIVATE,
  })
  visibility: SnippetVisibilityEnum;

  @ApiProperty({
    description: 'Whether the snippet is a favorite',
    example: false,
  })
  favorite: boolean;

  @ApiProperty({
    description: 'Owner identifier',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  ownerId: string;

  @ApiProperty({
    description: 'Associated tags',
    type: [TagResponseDto],
  })
  tags: TagResponseDto[];

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2026-07-18T10:30:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2026-07-18T10:30:00.000Z',
  })
  updatedAt: Date;
}
