import {
  Controller,
  Get,
  Query,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiCookieAuth,
} from '@nestjs/swagger';

import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { DashboardResponseDto } from './dto/dashboard-response.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

//////////////////////////////////////////////////////////
/////////////////// Dashboard Controller //////////////////
//////////////////////////////////////////////////////////

@ApiTags('Dashboard')
@ApiCookieAuth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  //////////////////////////////////////////////////////////
  ///////////////////// GET /dashboard /////////////////////
  //////////////////////////////////////////////////////////

  @Get()
  @ApiOperation({
    summary: 'Get dashboard summary',
    description:
      "Returns aggregated summary data for the authenticated user's snippets including counts, languages, tags, and recent activity.",
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard summary data.',
    type: DashboardResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error.',
  })
  async getDashboard(
    @CurrentUser('id') userId: string,
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardResponseDto> {
    return this.dashboardService.getDashboard(userId, query);
  }
}
