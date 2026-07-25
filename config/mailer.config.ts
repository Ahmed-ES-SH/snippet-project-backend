import { ConfigService } from '@nestjs/config';
import { join } from 'path';
import { EjsAdapter } from '@nestjs-modules/mailer/adapters/ejs.adapter';

////////////////////////////////////////////////////////
////////////////// Mailer Config ///////////////////////
////////////////////////////////////////////////////////

const MAILER_CONFIG = (config: ConfigService) => {
  const port = config.getOrThrow<number>('MAIL_PORT');

  return {
    transport: {
      host: config.getOrThrow<string>('MAIL_HOST'),
      port,
      secure: port === 465,
      auth: {
        user: config.getOrThrow<string>('MAIL_USER'),
        pass: config.getOrThrow<string>('MAIL_PASS'),
      },
    },
    defaults: {
      from: config.getOrThrow<string>('MAIL_FROM'),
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
