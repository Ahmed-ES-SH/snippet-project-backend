import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Snippet } from '../snippet/entities/snippet.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

//////////////////////////////////////////////////////////
/////////////////// Dashboard Module //////////////////////
//////////////////////////////////////////////////////////

@Module({
  imports: [TypeOrmModule.forFeature([Snippet])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
