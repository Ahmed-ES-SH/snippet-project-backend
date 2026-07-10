import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Session } from './entities/session.entity';

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  create(session: Partial<Session>) {
    const entity = this.sessionRepository.create(session);

    return this.sessionRepository.save(entity);
  }

  findByRefreshToken(refreshToken: string) {
    return this.sessionRepository.findOne({
      where: { refreshToken },
      relations: {
        user: true,
      },
    });
  }

  findUserSessions(userId: string) {
    return this.sessionRepository
      .createQueryBuilder('session')
      .leftJoinAndSelect('session.user', 'user')
      .where('user.id = :userId', { userId })
      .getMany();
  }

  delete(id: string) {
    return this.sessionRepository.delete(id);
  }

  deleteAll(userId: string) {
    return this.sessionRepository
      .createQueryBuilder()
      .delete()
      .where(
        `userId IN (
          SELECT id FROM users WHERE id = :userId
        )`,
        { userId },
      )
      .execute();
  }

  deleteUserSessions(userId: string): Promise<void> {
    return this.sessionRepository
      .createQueryBuilder()
      .delete()
      .from(Session)
      .where('"userId" = :userId', { userId })
      .execute()
      .then(() => undefined);
  }
}
