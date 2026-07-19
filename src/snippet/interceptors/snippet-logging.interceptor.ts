import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Request } from 'express';

//////////////////////////////////////////////////////////
////////////// Snippet Logging Interceptor ///////////////
//////////////////////////////////////////////////////////

@Injectable()
export class SnippetLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(SnippetLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, url } = request;
    const userId = (request.user as { id?: string })?.id;
    const now = Date.now();

    return next.handle().pipe(
      tap(() => {
        const elapsed = Date.now() - now;
        this.logger.log(
          `${method} ${url} ${elapsed}ms user=${userId ?? 'anonymous'}`,
        );
      }),
      catchError((error) => {
        const elapsed = Date.now() - now;
        this.logger.error(
          `${method} ${url} ${elapsed}ms user=${userId ?? 'anonymous'} error=${error.message}`,
        );
        return throwError(() => error);
      }),
    );
  }
}
