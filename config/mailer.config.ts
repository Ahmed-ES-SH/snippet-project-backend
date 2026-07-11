import { ConfigService } from '@nestjs/config';
import { join } from 'path';
import { EjsAdapter } from '@nestjs-modules/mailer/adapters/ejs.adapter';

const MAILER_CONFIG = (config: ConfigService) => {
  return {
    transport: {
      host: config.get<string>('MAIL_HOST'),
      port: config.get<number>('MAIL_PORT'),
      secure: false,
      auth: {
        user: config.get<string>('MAIL_USER'),
        pass: config.get<string>('MAIL_PASS'),
      },
    },
    defaults: {
      from: config.get<string>('MAIL_FROM'),
    },
    template: {
      dir: join(process.cwd(), 'src/mail/templates'),
      adapter: new EjsAdapter(),
      options: {
        strict: false,
      },
    },
  };
};

export const MAILER_MODULE_CONFIG = {
  inject: [ConfigService],
  useFactory: (config: ConfigService) => MAILER_CONFIG(config),
};
