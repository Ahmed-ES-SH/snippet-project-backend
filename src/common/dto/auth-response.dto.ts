import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from './user-response.dto';

//////////////////////////////////////////////////////////
//////////////////// Auth Response DTO ///////////////////
//////////////////////////////////////////////////////////

export class AuthResponseDto {
  @ApiProperty({
    description: 'Response message',
    example: 'Login successful.',
  })
  message: string;

  @ApiProperty({
    description: 'Authenticated user object',
    type: UserResponseDto,
  })
  user: UserResponseDto;
}
