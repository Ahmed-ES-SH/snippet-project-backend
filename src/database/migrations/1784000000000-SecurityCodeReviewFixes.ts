import { MigrationInterface, QueryRunner } from 'typeorm';

export class SecurityCodeReviewFixes1784000000000 implements MigrationInterface {
  name = 'SecurityCodeReviewFixes1784000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // L6: Make user_sessions.userId NOT NULL
    // First delete any orphaned sessions (if any exist)
    await queryRunner.query(
      `DELETE FROM "user_sessions" WHERE "userId" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_sessions" ALTER COLUMN "userId" SET NOT NULL`,
    );

    // H4: Add tokenVersion column to users table for single-use password reset tokens
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "tokenVersion" integer NOT NULL DEFAULT 0`,
    );

    // L2: Add unique index on session.refreshToken for lookup performance
    // First, truncate all existing sessions to purge plaintext tokens (C3 fix)
    await queryRunner.query(`TRUNCATE TABLE "user_sessions"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_session_refreshToken" ON "user_sessions" ("refreshToken")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert changes in reverse order
    await queryRunner.query(`DROP INDEX "public"."IDX_session_refreshToken"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "tokenVersion"`);
    await queryRunner.query(
      `ALTER TABLE "user_sessions" ALTER COLUMN "userId" DROP NOT NULL`,
    );
  }
}
