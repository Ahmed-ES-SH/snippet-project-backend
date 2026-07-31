# Core & Infrastructure Modules

This document contains all code for the Core & Infrastructure modules including App, Common, Database, and Mail.

---

## Table of Contents

- [main.ts](#maints)
- [app.module.ts](#appmodulets)
- [app.controller.ts](#appcontrollerts)
- [app.service.ts](#appservicets)
- [app.controller.spec.ts](#appcontrollerspects)
- [common/dto/index.ts](#commondtoindexts)
- [common/dto/auth-response.dto.ts](#commondtoauth-responsedtots)
- [common/dto/csrf-response.dto.ts](#commondtocsrf-responsedtots)
- [common/dto/message-response.dto.ts](#commondtomessage-responsedtots)
- [common/dto/pagination-meta.dto.ts](#commondtopagination-metadtots)
- [common/dto/user-response.dto.ts](#commondtouser-responsedtots)
- [common/dto/users-response.dto.ts](#commondtousers-responsedtots)
- [common/filters/all-exceptions.filter.ts](#commonfiltersall-exceptionsfilterts)
- [database/data-source.ts](#databasedata-sourcets)
- [mail/mail.module.ts](#mailmailmodulets)
- [mail/mail.service.ts](#mailmailservicets)

---

## `main.ts`

```typescript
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

  SwaggerModule.setup('api/v1/docs', app, documentFactory);

  //////////////////////////////////////////////////////////
  ////////////////////// Start App /////////////////////////
  //////////////////////////////////////////////////////////

  await app.listen(configService.get<number>('PORT', 5000));
}
bootstrap();
```

---

## `app.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { CONFIG_OPTIONS } from 'config/envConfig.config';
import { TYPEORM_CONFIG } from 'config/database.config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { SessionModule } from './session/session.module';
import { MailModule } from './mail/mail.module';
import { SnippetModule } from './snippet/snippet.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ConfigModule.forRoot(CONFIG_OPTIONS),
    TypeOrmModule.forRootAsync(TYPEORM_CONFIG),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 60,
      },
    ]),
    ScheduleModule.forRoot(),
    AuthModule,
    UserModule,
    SessionModule,
    MailModule,
    SnippetModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
```

---

## `app.controller.ts`

```typescript
import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AppService } from './app.service';
import { Public } from './auth/decorators/public.decorator';

@ApiTags('App')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Health check',
    description: 'Returns a greeting message to verify the API is running.',
  })
  @ApiResponse({
    status: 200,
    description: 'API is running successfully.',
    content: {
      'text/plain': {
        schema: {
          type: 'string',
          example: 'Hello World!',
        },
      },
    },
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
```

---

## `app.service.ts`

```typescript
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }
}
```

---

## `app.controller.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });
});
```

---

## `common/dto/index.ts`

```typescript
export { PaginationMetaDto } from './pagination-meta.dto';
export { MessageResponseDto } from './message-response.dto';
export { UserResponseDto } from './user-response.dto';
export { UsersResponseDto } from './users-response.dto';
export { AuthResponseDto } from './auth-response.dto';
export { CsrfResponseDto } from './csrf-response.dto';
```

---

## `common/dto/auth-response.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from './user-response.dto';

//////////////////////////////////////////////////////////
//////////////////// Auth Response DTO ///////////////////
//////////////////////////////////////////////////////////

export class AuthResponseDto {
  @ApiProperty({
    description: 'Response message',
    example: 'Login successful.',
  })
  message: string;

  @ApiProperty({
    description: 'Authenticated user object',
    type: UserResponseDto,
  })
  user: UserResponseDto;
}
```

---

## `common/dto/csrf-response.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// CSRF Response DTO ///////////////////
//////////////////////////////////////////////////////////

export class CsrfResponseDto {
  @ApiProperty({
    description: 'CSRF token for state-changing requests',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  csrfToken: string;
}
```

---

## `common/dto/message-response.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Message Response DTO ////////////////
//////////////////////////////////////////////////////////

export class MessageResponseDto {
  @ApiProperty({
    description: 'Response message',
    example: 'Operation completed successfully.',
  })
  message: string;
}
```

---

## `common/dto/pagination-meta.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Pagination Meta DTO /////////////////
//////////////////////////////////////////////////////////

export class PaginationMetaDto {
  @ApiProperty({
    description: 'Current page number',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Number of items per page',
    example: 10,
  })
  limit: number;

  @ApiProperty({
    description: 'Total number of items',
    example: 100,
  })
  total: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 10,
  })
  totalPages: number;

  @ApiProperty({
    description: 'Whether there is a next page',
    example: true,
  })
  hasNextPage: boolean;

  @ApiProperty({
    description: 'Whether there is a previous page',
    example: false,
  })
  hasPreviousPage: boolean;
}
```

---

## `common/dto/user-response.dto.ts`

```typescript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// User Response DTO ///////////////////
//////////////////////////////////////////////////////////

export class UserResponseDto {
  @ApiProperty({
    description: 'User unique identifier (UUID)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'User first name',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'User role',
    enum: ['user', 'admin'],
    example: 'user',
  })
  role: string;

  @ApiPropertyOptional({
    description: 'User avatar URL',
    example: 'https://example.com/avatar.jpg',
  })
  avatar: string | null;

  @ApiProperty({
    description: 'Whether the user email is verified',
    example: true,
  })
  emailVerified: boolean;

  @ApiProperty({
    description: 'Whether the user account is active',
    example: true,
  })
  isActive: boolean;

  @ApiPropertyOptional({
    description: 'Timestamp when the email was verified',
    example: '2025-01-15T10:30:00.000Z',
  })
  emailVerifiedAt: Date | null;

  @ApiProperty({
    description: 'Timestamp when the user was created',
    example: '2025-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Timestamp when the user was last updated',
    example: '2025-01-15T10:30:00.000Z',
  })
  updatedAt: Date;
}
```

---

## `common/dto/users-response.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from './user-response.dto';
import { PaginationMetaDto } from './pagination-meta.dto';

//////////////////////////////////////////////////////////
//////////////////// Users Response DTO //////////////////
//////////////////////////////////////////////////////////

export class UsersResponseDto {
  @ApiProperty({
    description: 'Array of user objects',
    type: [UserResponseDto],
  })
  data: UserResponseDto[];

  @ApiProperty({
    description: 'Pagination metadata',
    type: PaginationMetaDto,
  })
  meta: PaginationMetaDto;
}
```

---

## `common/filters/all-exceptions.filter.ts`

```typescript
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

//////////////////////////////////////////////////////////
/////////////// All Exceptions Filter /////////////////////
//////////////////////////////////////////////////////////

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: { field: string; message: string }[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as Record<string, unknown>;
        message = (responseObj.message as string) || message;
        errors = responseObj.errors as { field: string; message: string }[];
      }
    }

    if (status >= 500) {
      this.logger.error(
        `Unhandled exception: ${exception instanceof Error ? exception.message : String(exception)}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(status).json({
      statusCode: status,
      message,
      ...(errors && { errors }),
    });
  }
}
```

---

## `database/data-source.ts`

```typescript
import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import { getDatabaseSslOptions } from '../../config/database-ssl.helper';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'postgres',

  url: process.env.DATABASE_URL as string,

  entities: ['src/**/*.entity.ts'],

  migrations: ['src/database/migrations/*.ts'],

  synchronize: false,

  ssl: getDatabaseSslOptions(process.env.NODE_ENV, process.env.DB_CA_CERT),
} as DataSourceOptions);
```

---

## `mail/mail.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailerModule } from '@nestjs-modules/mailer';
import { MAILER_MODULE_CONFIG } from 'config/mailer.config';

@Module({
  imports: [MailerModule.forRootAsync(MAILER_MODULE_CONFIG)],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
```

---

## `mail/mail.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) {}

  //////////////////////////////////////////////////////////
  //////////////////// Send Email ///////////////////////////
  //////////////////////////////////////////////////////////

  private async send(
    to: string,
    subject: string,
    template: string,
    context: Record<string, unknown>,
  ): Promise<void> {
    await this.mailerService.sendMail({
      to,
      from: this.configService.getOrThrow<string>('MAIL_FROM'),
      subject,
      template,
      context,
    });
  }

  //////////////////////////////////////////////////////////
  /////////////// Verification Email ///////////////////////
  //////////////////////////////////////////////////////////

  async sendVerificationEmail(
    email: string,
    firstName: string,
    verificationUrl: string,
  ): Promise<void> {
    await this.send(email, 'Verify your email address', 'verify-email', {
      firstName,
      verificationUrl,
    });
  }

  //////////////////////////////////////////////////////////
  ///////////////// Password Reset //////////////////////////
  //////////////////////////////////////////////////////////

  async sendPasswordResetEmail(
    email: string,
    firstName: string,
    resetUrl: string,
  ): Promise<void> {
    await this.send(email, 'Reset your password', 'reset-password', {
      firstName,
      resetUrl,
    });
  }

  //////////////////////////////////////////////////////////
  ////////////////////// Welcome ////////////////////////////
  //////////////////////////////////////////////////////////

  async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    await this.send(email, 'Welcome!', 'welcome', {
      firstName,
    });
  }
}
```
