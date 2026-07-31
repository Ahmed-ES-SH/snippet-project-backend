import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';

import { UserRoleEnum } from '../enums/UserRole.enum';
import { Session } from '../../session/entities/session.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({
    type: 'varchar',
    length: 255,
  })
  email: string;

  @Exclude()
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  password: string | null;

  @Column({
    type: 'varchar',
    length: 100,
  })
  firstName: string;

  @Column({
    type: 'varchar',
    length: 100,
  })
  lastName: string;

  @Column({
    type: 'enum',
    enum: UserRoleEnum,
    default: UserRoleEnum.USER,
  })
  role: UserRoleEnum;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  avatar: string | null;

  @Column({
    type: 'boolean',
    default: false,
  })
  emailVerified: boolean;

  @Column({
    type: 'boolean',
    default: true,
  })
  isActive: boolean;

  @Exclude()
  @Column({
    type: 'int',
    default: 0,
  })
  failedLoginAttempts: number;

  @Exclude()
  @Column({
    type: 'timestamptz',
    nullable: true,
  })
  lockedUntil: Date | null;

  @Exclude()
  @Column({
    type: 'int',
    default: 0,
  })
  tokenVersion: number;

  @Column({
    type: 'timestamptz',
    nullable: true,
  })
  emailVerifiedAt: Date | null;

  @Exclude()
  @Index({ unique: true })
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  googleId: string | null;

  @Exclude()
  @Index({ unique: true })
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  githubId: string | null;

  @CreateDateColumn({
    type: 'timestamptz',
  })
  createdAt: Date;

  @UpdateDateColumn({
    type: 'timestamptz',
  })
  updatedAt: Date;

  @Exclude()
  @DeleteDateColumn({
    type: 'timestamptz',
    nullable: true,
  })
  deletedAt: Date | null;

  @OneToMany(() => Session, (session) => session.user)
  sessions: Session[];
}
