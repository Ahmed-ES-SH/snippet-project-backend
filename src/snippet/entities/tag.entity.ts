import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Snippet } from './snippet.entity';

//////////////////////////////////////////////////////////
//////////////////// Tag Entity //////////////////////////
//////////////////////////////////////////////////////////

@Entity('tags')
export class Tag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({
    type: 'varchar',
    length: 100,
  })
  name: string;

  @CreateDateColumn({
    type: 'timestamptz',
  })
  createdAt: Date;

  @ManyToMany(() => Snippet, (snippet) => snippet.tags)
  snippets: Snippet[];
}
