////////////////////////////////////////////////////////
//////////////////// Imports /////////////////////////////
////////////////////////////////////////////////////////

import { NestFactory } from '@nestjs/core';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';

import cookieParser from 'cookie-parser';
////////////////////////////////////////////////////////
//////////////////// Bootstrap ///////////////////////////
////////////////////////////////////////////////////////

async function bootstrap() {
  //////////////////////////////////////////////////////////
  //////////////////// Create App //////////////////////////
  //////////////////////////////////////////////////////////

  const app = await NestFactory.create(AppModule);

  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  app.useGlobalFilters(new AllExceptionsFilter());

  //////////////////////////////////////////////////////////
  ////////////////// Global Validation /////////////////////
  //////////////////////////////////////////////////////////

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.use(cookieParser());
  app.use(helmet());

  const configService = app.get(ConfigService);
  app.enableCors({
    origin: configService.getOrThrow<string>('FRONTEND_URL'),
    credentials: true,
  });

  //////////////////////////////////////////////////////////
  ///////////////////// Global Prefix //////////////////////
  //////////////////////////////////////////////////////////

  app.setGlobalPrefix('api/v1');

  //////////////////////////////////////////////////////////
  ////////////////////// Swagger ///////////////////////////
  //////////////////////////////////////////////////////////

  const config = new DocumentBuilder()
    .setTitle('Snippet-Project API')
    .setDescription(
      `
## Snippet-Project Backend API

A comprehensive REST API for managing users, authentication, and sessions.

### Authentication
This API supports two authentication methods:

1. **JWT Bearer Token** - Include the access token in the Authorization header:
   \`Authorization: Bearer <access_token>\`

2. **Cookie-based** - Authentication tokens are stored in HTTP-only cookies:
   - \`access_token\` - JWT access token (15 minutes expiry)
   - \`refresh_token\` - JWT refresh token (7 days expiry)

### CSRF Protection
State-changing requests (POST, PATCH, DELETE) require a valid CSRF token.
Obtain a CSRF token via \`GET /api/v1/auth/csrf\` and include it in the \`X-CSRF-Token\` header.

### Rate Limiting
- Login endpoint: 5 attempts per minute
- Other endpoints may have their own rate limits

### OAuth Providers
- **GitHub**: \`GET /api/v1/auth/github\`
- **Google**: \`GET /api/v1/auth/google\`
      `,
    )
    .setVersion('1.0')
    .setContact('API Support', 'support@example.com', 'https://example.com')
    .setLicense('MIT', 'https://opensource.org/licenses/MIT')
    .addTag('App', 'Health check and basic API info')
    .addTag('Auth', 'Authentication, registration, and OAuth flows')
    .addTag('Users', 'User management operations')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT access token',
      },
      'access-token',
    )
    .addCookieAuth('refresh_token', {
      type: 'apiKey',
      in: 'cookie',
      description: 'Refresh token stored in cookie',
    })
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);

  if (configService.get<string>('NODE_ENV') !== 'production') {
    SwaggerModule.setup('api/v1/docs', app, documentFactory);
  }

  //////////////////////////////////////////////////////////
  ////////////////////// Start App /////////////////////////
  //////////////////////////////////////////////////////////

  await app.listen(configService.get<number>('PORT', 5000));
}
bootstrap();
