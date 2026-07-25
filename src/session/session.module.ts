import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Session } from './entities/session.entity';
import { SessionService } from './session.service';

///////////////////////////////////////////////////////////////////
////////////////////// Session Module ////////////////////////////
///////////////////////////////////////////////////////////////////
// Manages user session entities and provides session CRUD
// operations. Exports SessionService for auth module usage.
///////////////////////////////////////////////////////////////////

@Module({
  imports: [TypeOrmModule.forFeature([Session])],
  providers: [SessionService],
  exports: [SessionService],
})
export class SessionModule {}
