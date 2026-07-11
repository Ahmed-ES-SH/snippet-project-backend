import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// CSRF Response DTO ///////////////////
//////////////////////////////////////////////////////////

export class CsrfResponseDto {
  @ApiProperty({
    description: 'CSRF token for state-changing requests',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  csrfToken: string;
}
