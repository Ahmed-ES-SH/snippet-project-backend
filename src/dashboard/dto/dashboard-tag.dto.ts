import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Dashboard Tag DTO //////////////////////
//////////////////////////////////////////////////////////

export class DashboardTagDto {
  @ApiProperty({
    description: 'Tag name',
    example: 'javascript',
  })
  name: string;

  @ApiProperty({
    description: 'Number of snippets with this tag',
    example: 8,
  })
  count: number;
}
