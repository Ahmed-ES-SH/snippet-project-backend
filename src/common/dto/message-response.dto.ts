import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Message Response DTO ////////////////
//////////////////////////////////////////////////////////

export class MessageResponseDto {
  @ApiProperty({
    description: 'Response message',
    example: 'Operation completed successfully.',
  })
  message: string;
}
