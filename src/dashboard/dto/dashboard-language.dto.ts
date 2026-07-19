import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Dashboard Language DTO //////////////////
//////////////////////////////////////////////////////////

export class DashboardLanguageDto {
  @ApiProperty({
    description: 'Programming language name',
    example: 'TypeScript',
  })
  name: string;

  @ApiProperty({
    description: 'Number of snippets using this language',
    example: 15,
  })
  count: number;
}
