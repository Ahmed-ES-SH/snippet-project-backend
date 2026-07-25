import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { getDatabaseSslOptions } from './database-ssl.helper';

export const DATABASE_CONFIG = (
  config: ConfigService,
): TypeOrmModuleOptions => {
  return {
    type: 'postgres',
    url: config.getOrThrow<string>('DATABASE_URL'),
    autoLoadEntities: true,
    synchronize: false,
    ssl: getDatabaseSslOptions(
      config.get<string>('NODE_ENV'),
      config.get<string>('DB_CA_CERT'),
    ),
  };
};

export const TYPEORM_CONFIG = {
  inject: [ConfigService],
  useFactory: (config: ConfigService): TypeOrmModuleOptions =>
    DATABASE_CONFIG(config),
};
