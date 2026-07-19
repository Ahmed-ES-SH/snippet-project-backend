import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
////////////////// Tag Response DTO //////////////////////
//////////////////////////////////////////////////////////

export class TagResponseDto {
  @ApiProperty({
    description: 'Tag identifier',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  id: string;

  @ApiProperty({
    description: 'Tag name',
    example: 'javascript',
  })
  name: string;
}
