import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Session } from './entities/session.entity';
import { createHash } from 'crypto';

///////////////////////////////////////////////////////////////////
////////////////////// Session Service ///////////////////////////
///////////////////////////////////////////////////////////////////
// Manages user session lifecycle including creation, lookup,
// and deletion. Refresh tokens are hashed before storage.
///////////////////////////////////////////////////////////////////

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Create Session //////////////////////////
  /////////////////////////////////////////////////////////////////
  // Creates a new session with a hashed refresh token.
  /////////////////////////////////////////////////////////////////
  async create(
    session: Partial<Session> & { ipAddress?: string; userAgent?: string },
  ): Promise<Session> {
    if (!session.refreshToken) {
      throw new Error('Refresh token is required to create a session.');
    }

    const hashedToken = this.hashToken(session.refreshToken);
    const entity = this.sessionRepository.create({
      ...session,
      refreshToken: hashedToken,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
    });
    return this.sessionRepository.save(entity);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Find Session by Refresh Token ///////////
  /////////////////////////////////////////////////////////////////
  // Finds a session by its hashed refresh token with user relation.
  /////////////////////////////////////////////////////////////////
  findByRefreshToken(refreshToken: string) {
    const hashed = this.hashToken(refreshToken);
    return this.sessionRepository.findOne({
      where: { refreshToken: hashed },
      relations: {
        user: true,
      },
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Find User Sessions //////////////////////
  /////////////////////////////////////////////////////////////////
  // Returns all sessions for a specific user with user relation.
  /////////////////////////////////////////////////////////////////
  findUserSessions(userId: string) {
    return this.sessionRepository
      .createQueryBuilder('session')
      .leftJoinAndSelect('session.user', 'user')
      .where('user.id = :userId', { userId })
      .getMany();
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Delete Session //////////////////////////
  /////////////////////////////////////////////////////////////////
  // Deletes a single session by ID.
  /////////////////////////////////////////////////////////////////
  delete(id: string) {
    return this.sessionRepository.delete(id);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Delete User Sessions ////////////////////
  /////////////////////////////////////////////////////////////////
  // Deletes all sessions for a user using TypeORM query builder.
  // Returns void after completion.
  /////////////////////////////////////////////////////////////////
  deleteUserSessions(userId: string): Promise<void> {
    return this.sessionRepository
      .createQueryBuilder()
      .delete()
      .from(Session)
      .where('"userId" = :userId', { userId })
      .execute()
      .then(() => undefined);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Create Session With Cap /////////////////
  /////////////////////////////////////////////////////////////////
  // Creates a new session, evicting the oldest if the user
  // already has maxSessions sessions (default 10).
  /////////////////////////////////////////////////////////////////
  async createWithCap(
    session: Partial<Session> & { ipAddress?: string; userAgent?: string },
    maxSessions = 10,
  ): Promise<Session> {
    if (!session.user?.id) {
      throw new Error('User is required to create a session with cap.');
    }

    const sessions = await this.findUserSessions(session.user.id);

    if (sessions.length >= maxSessions) {
      await this.deleteOldestSession(session.user.id);
    }

    return this.create(session);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Delete Oldest Session ///////////////////
  /////////////////////////////////////////////////////////////////
  // Finds and deletes the oldest session for a user.
  // Used to enforce session limit (max 10 per user).
  /////////////////////////////////////////////////////////////////
  async deleteOldestSession(userId: string): Promise<void> {
    const oldest = await this.sessionRepository.findOne({
      where: {
        user: {
          id: userId,
        },
      },
      order: {
        createdAt: 'ASC',
      },
      relations: {
        user: true,
      },
    });

    if (oldest) {
      await this.delete(oldest.id);
    }
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Hash Token //////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Creates a SHA-256 hash of the token for secure storage.
  /////////////////////////////////////////////////////////////////
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
