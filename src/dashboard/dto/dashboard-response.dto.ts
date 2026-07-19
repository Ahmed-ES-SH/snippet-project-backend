import { ApiProperty } from '@nestjs/swagger';

import { DashboardActivityDto } from './dashboard-activity.dto';
import { DashboardCountsDto } from './dashboard-counts.dto';
import { DashboardLanguageDto } from './dashboard-language.dto';
import { DashboardTagDto } from './dashboard-tag.dto';

//////////////////////////////////////////////////////////
///////////////// Dashboard Response DTO //////////////////
//////////////////////////////////////////////////////////

export class DashboardResponseDto {
  @ApiProperty({
    description: 'Snippet counts by category',
    type: DashboardCountsDto,
  })
  counts: DashboardCountsDto;

  @ApiProperty({
    description: 'Most used programming languages',
    type: [DashboardLanguageDto],
  })
  languages: DashboardLanguageDto[];

  @ApiProperty({
    description: 'Most used tags',
    type: [DashboardTagDto],
  })
  tags: DashboardTagDto[];

  @ApiProperty({
    description: 'Recently updated snippets',
    type: [DashboardActivityDto],
  })
  recentActivity: DashboardActivityDto[];
}
