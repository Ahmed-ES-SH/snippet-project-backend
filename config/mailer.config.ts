import { ConfigService } from '@nestjs/config';

const MAILER_CONFIG = (config: ConfigService) => {
  return {
    transport: {
      host: config.get<string>('MAILER_HOST'),
      port: config.get<number>('MAILER_PORT'),
      secure: false,
      auth: {
        user: config.get<string>('MAILER_USER'),
        passowrd: config.get<string>('MAILER_PASSWORD'),
      },
    },
  };
};

export const MAILER_MODULE_CONFIG = {
  inject: [ConfigService],
  useFactory: (config: ConfigService) => MAILER_CONFIG(config),
};
