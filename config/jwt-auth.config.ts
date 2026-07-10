import { ConfigService } from '@nestjs/config';
import { JwtModuleAsyncOptions, JwtModuleOptions } from '@nestjs/jwt';

export const JWT_CONFIG = (config: ConfigService): JwtModuleOptions => ({
  secret: config.getOrThrow<string>('JWT_SECRET'),
  signOptions: {
    expiresIn: config.getOrThrow<number>('JWT_EXPIRES_IN'),
  },
});

export const JWT_MODULE_CONFIG: JwtModuleAsyncOptions = {
  inject: [ConfigService],
  useFactory: (config: ConfigService): JwtModuleOptions => JWT_CONFIG(config),
};
