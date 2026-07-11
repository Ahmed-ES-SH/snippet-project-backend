import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Session } from './entities/session.entity';
import { SessionService } from './session.service';
import { SessionController } from './session.controller';

///////////////////////////////////////////////////////////////////
////////////////////// Session Module ////////////////////////////
///////////////////////////////////////////////////////////////////
// Manages user session entities and provides session CRUD
// operations. Exports SessionService for auth module usage.
///////////////////////////////////////////////////////////////////

@Module({
  imports: [TypeOrmModule.forFeature([Session])],
  controllers: [SessionController],
  providers: [SessionService],
  exports: [SessionService],
})
export class SessionModule {}
