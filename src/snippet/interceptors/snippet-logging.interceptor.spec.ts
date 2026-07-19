import { ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable, of, throwError } from 'rxjs';

import { SnippetLoggingInterceptor } from './snippet-logging.interceptor';

//////////////////////////////////////////////////////////
////////////// Snippet Logging Interceptor Spec ////////////
//////////////////////////////////////////////////////////

describe('SnippetLoggingInterceptor', () => {
  let interceptor: SnippetLoggingInterceptor;

  const createMockExecutionContext = (
    request: Record<string, unknown>,
  ): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  const createMockCallHandler = (
    response?: unknown,
    error?: Error,
  ): CallHandler => {
    return {
      handle: () => {
        if (error) {
          return throwError(() => error);
        }
        return of(response ?? {});
      },
    } as unknown as CallHandler;
  };

  beforeEach(() => {
    interceptor = new SnippetLoggingInterceptor();
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  //////////////////////////////////////////////////////////
  ///////////////////// intercept ///////////////////////////
  //////////////////////////////////////////////////////////

  describe('intercept', () => {
    it('should log method, url, elapsed, and userId on success', (done) => {
      const request = {
        method: 'GET',
        url: '/snippets',
        user: { id: 'user-1' },
      };
      const context = createMockExecutionContext(request);
      const callHandler = createMockCallHandler({ data: 'test' });

      const result = interceptor.intercept(context, callHandler);

      result.subscribe({
        next: () => {
          expect(Logger.prototype.log).toHaveBeenCalledTimes(1);
          const logMessage = (Logger.prototype.log as jest.Mock).mock
            .calls[0][0];
          expect(logMessage).toContain('GET');
          expect(logMessage).toContain('/snippets');
          expect(logMessage).toContain('user=user-1');
          expect(logMessage).toMatch(/\d+ms/);
          done();
        },
      });
    });

    it('should log as anonymous when user is missing', (done) => {
      const request = {
        method: 'POST',
        url: '/snippets',
        user: undefined,
      };
      const context = createMockExecutionContext(request);
      const callHandler = createMockCallHandler({ data: 'created' });

      const result = interceptor.intercept(context, callHandler);

      result.subscribe({
        next: () => {
          const logMessage = (Logger.prototype.log as jest.Mock).mock
            .calls[0][0];
          expect(logMessage).toContain('user=anonymous');
          done();
        },
      });
    });

    it('should log error on failed request', (done) => {
      const request = {
        method: 'DELETE',
        url: '/snippets/123',
        user: { id: 'user-1' },
      };
      const context = createMockExecutionContext(request);
      const error = new Error('Something went wrong');
      const callHandler = createMockCallHandler(undefined, error);

      const result = interceptor.intercept(context, callHandler);

      result.subscribe({
        error: () => {
          expect(Logger.prototype.error).toHaveBeenCalledTimes(1);
          const errorMessage = (Logger.prototype.error as jest.Mock).mock
            .calls[0][0];
          expect(errorMessage).toContain('DELETE');
          expect(errorMessage).toContain('/snippets/123');
          expect(errorMessage).toContain('user=user-1');
          expect(errorMessage).toContain('error=Something went wrong');
          done();
        },
      });
    });

    it('should re-throw the error after logging', (done) => {
      const request = {
        method: 'GET',
        url: '/snippets',
        user: { id: 'user-1' },
      };
      const context = createMockExecutionContext(request);
      const error = new Error('Test error');
      const callHandler = createMockCallHandler(undefined, error);

      const result = interceptor.intercept(context, callHandler);

      result.subscribe({
        error: (err) => {
          expect(err).toBe(error);
          done();
        },
      });
    });

    it('should log elapsed time', (done) => {
      const request = {
        method: 'GET',
        url: '/snippets',
        user: { id: 'user-1' },
      };
      const context = createMockExecutionContext(request);
      const callHandler = createMockCallHandler({ data: 'test' });

      const result = interceptor.intercept(context, callHandler);

      result.subscribe({
        next: () => {
          const logMessage = (Logger.prototype.log as jest.Mock).mock
            .calls[0][0];
          expect(logMessage).toMatch(/\d+ms/);
          done();
        },
      });
    });
  });
});
