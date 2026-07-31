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
    let customData: Record<string, unknown> = {};

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        const responseObj = exceptionResponse as Record<string, unknown>;

        // استخراج message و errors للتعامل معهما بشكل خاص إذا وُجدا
        message = (responseObj.message as string) || message;
        errors = responseObj.errors as { field: string; message: string }[];

        // استخراج باقي البيانات المخصصة (مثل code) مع تجاهل الخصائص الأساسية
        const {
          message: _,
          statusCode: __,
          errors: ___,
          ...rest
        } = responseObj;
        customData = rest;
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
      ...customData, // هكذا سيظهر حقل code وكل البيانات المخصصة في الـ JSON
    });
  }
}
