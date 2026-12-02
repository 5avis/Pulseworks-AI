import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Convert JWT_EXPIRES_IN (e.g., "1d", "12h", "30m") into milliseconds for cookie maxAge
function getCookieMaxAgeMs() {
  const raw = (process.env.JWT_EXPIRES_IN || '').trim();
  const match = /^(\d+)([smhd])$/i.exec(raw);

  if (match) {
    const value = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    return value * multipliers[unit];
  }

  const days = Number(process.env.COOKIE_EXPIRES_DAYS) || 1;
  return days * 24 * 60 * 60 * 1000;
}

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
    maxAge: getCookieMaxAgeMs(),
  };
}

function signToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw createHttpError(500, 'JWT_SECRET is not configured.');
  }

  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

// POST /api/auth/register - Register a new member account and set JWT cookie
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw createHttpError(409, 'An account with this email already exists.');
  }

  // Always enforce role "member" on public registration
  const user = await User.create({
    name,
    email,
    password,
    role: 'member',
  });

  const token = signToken(user._id);
  res.cookie('token', token, getCookieOptions());

  return res.status(201).json({ user });
});

// POST /api/auth/login - Authenticate user and set JWT cookie
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const isValidPassword = user ? await user.comparePassword(password) : false;

  if (!user || !isValidPassword) {
    throw createHttpError(401, 'Invalid email or password.');
  }

  const token = signToken(user._id);
  res.cookie('token', token, getCookieOptions());

  return res.status(200).json({ user: user.toJSON() });
});

// POST /api/auth/logout - Clear the JWT cookie
export const logout = asyncHandler(async (_req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProd,
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
  });

  return res.status(200).json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me - Return the currently authenticated user
export const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json({ user: req.user });
});
