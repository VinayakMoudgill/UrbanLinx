import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { User, Vendor } from "../models";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  refreshCookieOptions,
} from "../utils/jwt";

const REFRESH_COOKIE = "ul_refresh";

const issueTokens = async (user: User, res: Response) => {
  const payload = { id: user.id, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  await user.update({ refreshToken });
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
  return accessToken;
};

export const register = async (req: Request, res: Response) => {
  const { name, email, password, phone, address, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "name, email and password are required" });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }
  const safeRole = role === "VENDOR" ? "VENDOR" : "CUSTOMER";

  const existing = await User.findOne({ where: { email } });
  if (existing) return res.status(409).json({ message: "Email already registered" });

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed, role: safeRole, phone, address });
  const accessToken = await issueTokens(user, res);
  return res.status(201).json({ user: user.toSafeJSON(), accessToken });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "email and password are required" });

  const user = await User.findOne({ where: { email } });
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ message: "Invalid credentials" });

  const accessToken = await issueTokens(user, res);
  return res.json({ user: user.toSafeJSON(), accessToken });
};

export const refresh = async (req: Request, res: Response) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) return res.status(401).json({ message: "No refresh token" });

  try {
    const payload = verifyRefreshToken(token);
    const user = await User.findByPk(payload.id);
    if (!user || user.refreshToken !== token) {
      return res.status(401).json({ message: "Refresh token revoked" });
    }
    const accessToken = await issueTokens(user, res);
    return res.json({ user: user.toSafeJSON(), accessToken });
  } catch {
    return res.status(401).json({ message: "Invalid refresh token" });
  }
};

export const logout = async (req: Request, res: Response) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await User.update({ refreshToken: null }, { where: { id: payload.id } });
    } catch {
      /* ignore */
    }
  }
  const { maxAge: _m, ...clearOpts } = refreshCookieOptions() as any;
  res.clearCookie(REFRESH_COOKIE, clearOpts);
  return res.json({ message: "Logged out" });
};

export const me = async (req: Request, res: Response) => {
  const user = await User.findByPk(req.user!.id, {
    include: [{ model: Vendor, as: "vendor" }],
  });
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json({ user: user.toSafeJSON() });
};

export const updateProfile = async (req: Request, res: Response) => {
  const user = await User.findByPk(req.user!.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  const { name, phone, address } = req.body;
  await user.update({ name: name ?? user.name, phone: phone ?? user.phone, address: address ?? user.address });
  return res.json({ user: user.toSafeJSON() });
};
