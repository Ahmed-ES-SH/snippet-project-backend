import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const DATABASE_CONFIG = (
  config: ConfigService,
): TypeOrmModuleOptions => {
  return {
    type: 'postgres',
    url: config.get<string>('DATABASE_URL'),
    autoLoadEntities: true,
    synchronize: false,
    ssl: {
      rejectUnauthorized: false,
    },
  };
};

export const TYPEORM_CONFIG = {
  inject: [ConfigService],
  useFactory: (config: ConfigService): TypeOrmModuleOptions =>
    DATABASE_CONFIG(config),
};
