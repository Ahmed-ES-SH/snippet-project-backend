import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from './user-response.dto';
import { PaginationMetaDto } from './pagination-meta.dto';

//////////////////////////////////////////////////////////
//////////////////// Users Response DTO //////////////////
//////////////////////////////////////////////////////////

export class UsersResponseDto {
  @ApiProperty({
    description: 'Array of user objects',
    type: [UserResponseDto],
  })
  data: UserResponseDto[];

  @ApiProperty({
    description: 'Pagination metadata',
    type: PaginationMetaDto,
  })
  meta: PaginationMetaDto;
}
