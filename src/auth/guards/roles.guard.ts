import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { ROLES_KEY } from '../decorators/roles.decorator';

///////////////////////////////////////////////////////////////////
////////////////////// Roles Guard ///////////////////////////////
///////////////////////////////////////////////////////////////////
// Guard that checks if the authenticated user has the required
// roles. Used with @Roles() decorator for role-based access.
///////////////////////////////////////////////////////////////////

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Check User Roles ////////////////////////
  /////////////////////////////////////////////////////////////////
  // Returns true if no roles are required or user has required role.
  // Returns false if user is missing or lacks required role.
  /////////////////////////////////////////////////////////////////
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: { role?: string } }>();

    const user = request.user;

    if (!user) {
      return false;
    }

    return requiredRoles.includes(user.role ?? '');
  }
}
