export {};

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        tokenVersion: number;
      };
      userDoc?: import("../models/User").UserDoc;
      adminId?: string;
    }
  }
}
