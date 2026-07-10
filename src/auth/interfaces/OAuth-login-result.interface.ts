import { User } from 'src/user/entities/user.entity';

export interface OAuthLoginResult {
  user: User;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}
