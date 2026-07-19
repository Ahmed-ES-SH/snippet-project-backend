import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Dashboard Counts DTO //////////////////
//////////////////////////////////////////////////////////

export class DashboardCountsDto {
  @ApiProperty({
    description: 'Total number of snippets',
    example: 10,
  })
  total: number;

  @ApiProperty({
    description: 'Number of public snippets',
    example: 5,
  })
  public: number;

  @ApiProperty({
    description: 'Number of private snippets',
    example: 5,
  })
  private: number;

  @ApiProperty({
    description: 'Number of favorite snippets',
    example: 2,
  })
  favorite: number;
}
