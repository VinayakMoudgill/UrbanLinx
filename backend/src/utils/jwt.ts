import jwt from "jsonwebtoken";
import { UserRole } from "../models/User";

export interface TokenPayload {
  id: number;
  role: UserRole;
}

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "dev_access_secret";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "dev_refresh_secret";

export const signAccessToken = (payload: TokenPayload) =>
  jwt.sign(payload, ACCESS_SECRET, { expiresIn: process.env.ACCESS_TOKEN_EXPIRES || "15m" } as jwt.SignOptions);

export const signRefreshToken = (payload: TokenPayload) =>
  jwt.sign(payload, REFRESH_SECRET, { expiresIn: process.env.REFRESH_TOKEN_EXPIRES || "7d" } as jwt.SignOptions);

export const verifyAccessToken = (token: string) => jwt.verify(token, ACCESS_SECRET) as TokenPayload;
export const verifyRefreshToken = (token: string) => jwt.verify(token, REFRESH_SECRET) as TokenPayload;

// Session cookie by default (cleared when the browser closes); set PERSIST_LOGIN=true for 7-day persistence
export const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: (process.env.NODE_ENV === "production" ? "none" : "lax") as "none" | "lax",
  ...(process.env.PERSIST_LOGIN === "true" ? { maxAge: 7 * 24 * 60 * 60 * 1000 } : {}),
  path: "/",
});
