import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { User } from '../../user/entities/user.entity';

///////////////////////////////////////////////////////////////////
////////////////////// Session Entity ////////////////////////////
///////////////////////////////////////////////////////////////////
// Database entity representing a user session. Stores hashed
// refresh tokens and session metadata for authentication.
///////////////////////////////////////////////////////////////////

@Entity('user_sessions')
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @ManyToOne(() => User, {
    onDelete: 'CASCADE',
  })
  user: User;

  @Index({ unique: true })
  @Column()
  refreshToken: string;

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
