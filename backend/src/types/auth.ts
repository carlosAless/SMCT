export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthCredential {
  userId: string;
  name: string;
  email: string;
  active: boolean;
  password: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface AuthToken {
  sub: string;
  name: string;
  email: string;
}
