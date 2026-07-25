import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Dashboard Query DTO /////////////////////
//////////////////////////////////////////////////////////

export class DashboardQueryDto {
  @ApiPropertyOptional({
    description: 'Maximum number of languages to return',
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 25,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(25)
  languagesLimit = 10;

  @ApiPropertyOptional({
    description: 'Maximum number of tags to return',
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 25,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(25)
  tagsLimit = 10;

  @ApiPropertyOptional({
    description: 'Maximum number of recent activity items to return',
    example: 5,
    default: 5,
    minimum: 1,
    maximum: 25,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(25)
  activityLimit = 5;
}
