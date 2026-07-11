import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

///////////////////////////////////////////////////////////////////
////////////////////// JWT Auth Guard ////////////////////////////
///////////////////////////////////////////////////////////////////
// Guard that validates JWT access tokens from cookies.
// Skips validation for routes marked with @Public() decorator.
///////////////////////////////////////////////////////////////////

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Check Authentication ////////////////////
  /////////////////////////////////////////////////////////////////
  // Returns true for public routes, otherwise delegates to JWT
  // validation from passport.
  /////////////////////////////////////////////////////////////////
  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }
}
