import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';

//////////////////////////////////////////////////////////
////////////////// Create Snippet DTO ////////////////////
//////////////////////////////////////////////////////////

export class CreateSnippetDto {
  @ApiProperty({
    description: 'Snippet title',
    example: 'Hello World',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({
    description: 'Snippet description',
    example: 'A simple hello world program',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({
    description: 'Snippet source code',
    example: 'console.log("Hello, World!");',
    maxLength: 50000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50_000)
  sourceCode: string;

  @ApiPropertyOptional({
    description: 'Programming language',
    example: 'TypeScript',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  language?: string;

  @ApiPropertyOptional({
    description: 'Snippet visibility',
    enum: SnippetVisibilityEnum,
    default: SnippetVisibilityEnum.PRIVATE,
  })
  @IsOptional()
  @IsEnum(SnippetVisibilityEnum)
  visibility?: SnippetVisibilityEnum;

  @ApiPropertyOptional({
    description: 'Whether the snippet is a favorite',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  favorite?: boolean;

  @ApiPropertyOptional({
    description: 'Array of tag names',
    example: ['javascript', 'utility'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
