import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { MailerModule } from '@nestjs-modules/mailer';
import { MAILER_MODULE_CONFIG } from 'config/mailer.config';

@Module({
  imports: [MailerModule.forRootAsync(MAILER_MODULE_CONFIG)],
  controllers: [MailController],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
