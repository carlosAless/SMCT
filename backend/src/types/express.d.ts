import type { AuthToken } from "./auth.js";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthToken;
    }
  }
}

export {};
