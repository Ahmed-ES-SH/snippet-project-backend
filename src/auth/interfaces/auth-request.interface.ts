import { Request } from 'express';
import { User } from '../../user/entities/user.entity';

export interface AuthRequest extends Request {
  user: User;
  cookies: {
    access_token?: string;
    refresh_token?: string;
  };
}
