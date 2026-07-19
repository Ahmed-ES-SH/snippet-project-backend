import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

//////////////////////////////////////////////////////////
/////////////////// Snippet Decorator ////////////////////
//////////////////////////////////////////////////////////

interface SnippetRequest extends Request {
  snippet?: Record<string, unknown>;
}

export const Snippet = createParamDecorator(
  (data: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<SnippetRequest>();
    const { snippet } = request;

    return data ? snippet?.[data] : snippet;
  },
);
