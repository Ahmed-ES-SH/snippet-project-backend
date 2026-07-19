import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from '../../user/entities/user.entity';
import { Tag } from './tag.entity';
import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';

//////////////////////////////////////////////////////////
/////////////////// Snippet Entity ///////////////////////
//////////////////////////////////////////////////////////

@Entity('snippets')
export class Snippet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'varchar',
    length: 255,
  })
  title: string;

  @Column({
    type: 'text',
    nullable: true,
  })
  description: string | null;

  @Column({
    type: 'text',
  })
  sourceCode: string;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  language: string | null;

  @Column({
    type: 'enum',
    enum: SnippetVisibilityEnum,
    default: SnippetVisibilityEnum.PRIVATE,
  })
  visibility: SnippetVisibilityEnum;

  @Column({
    type: 'boolean',
    default: false,
  })
  favorite: boolean;

  @Index('IDX_snippet_owner')
  @Column({
    type: 'uuid',
  })
  ownerId: string;

  @ManyToOne(() => User)
  owner: User;

  @ManyToMany(() => Tag, (tag) => tag.snippets)
  @JoinTable({
    name: 'snippet_tags',
    joinColumn: { name: 'snippetId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tagId', referencedColumnName: 'id' },
  })
  tags: Tag[];

  @CreateDateColumn({
    type: 'timestamptz',
  })
  createdAt: Date;

  @UpdateDateColumn({
    type: 'timestamptz',
  })
  updatedAt: Date;
}
