import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { User } from '../../user/entities/user.entity';

///////////////////////////////////////////////////////////////////
////////////////////// Current User Decorator ////////////////////
///////////////////////////////////////////////////////////////////
// Parameter decorator that extracts the authenticated user from
// the request object. Optionally returns a specific user property.
///////////////////////////////////////////////////////////////////

export const CurrentUser = createParamDecorator(
  (property: keyof User | undefined, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const user = request.user;

    return property ? user?.[property] : user;
  },
);
