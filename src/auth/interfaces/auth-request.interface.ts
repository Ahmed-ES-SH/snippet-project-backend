import { Request } from 'express';
import { User } from '../../user/entities/user.entity';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Request Interface ////////////////////
///////////////////////////////////////////////////////////////////
// Extends Express Request with authenticated user and auth cookies.
// Used in controllers that require access to both user and tokens.
///////////////////////////////////////////////////////////////////

export interface AuthRequest extends Request {
  user: User;
  cookies: {
    access_token?: string;
    refresh_token?: string;
  };
}
