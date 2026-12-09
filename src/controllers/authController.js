import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import logger from '../utils/logger.js';

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  };
}

function setAuthCookie(res, userId) {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

  res.cookie('token', token, {
    ...getCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const totalUsers = await User.countDocuments();
    const role = totalUsers === 0 ? 'Admin' : 'Member';

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
    });

    setAuthCookie(res, user._id.toString());
    logger.info('User registered', {
      action: 'REGISTER',
      user: user._id.toString(),
      endpoint: 'POST /api/auth/register',
    });

    return res.status(201).json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    if (!user || user.isActive === false) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    setAuthCookie(res, user._id.toString());
    logger.info('User logged in', {
      action: 'LOGIN',
      user: user._id.toString(),
      endpoint: 'POST /api/auth/login',
    });

    return res.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export function logout(req, res) {
  res.clearCookie('token', getCookieOptions());

  logger.info('User logged out', {
    action: 'LOGOUT',
    user: req.user?._id?.toString() || 'unknown',
    endpoint: 'POST /api/auth/logout',
  });

  return res.json({ message: 'Logged out successfully' });
}

export function getMe(req, res) {
  return res.json({
    user: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      isActive: req.user.isActive,
    },
  });
}
