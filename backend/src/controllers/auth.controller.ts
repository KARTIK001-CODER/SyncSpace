import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { env } from '../config/env';
import { logger } from '../config/logger';

export const generateTokens = (userId: string, email: string) => {
  const accessToken = jwt.sign({ userId, email }, env.JWT_SECRET, { expiresIn: '1d' }); // 1 day for easier dev testing
  const refreshToken = jwt.sign({ userId, email }, env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

export const register = async (req: Request, res: Response) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'A user with this email already exists' });
    }

    // Avatar generation if empty (using initial-based avatar service or placeholder)
    const avatarUrl = req.file 
      ? (req.file.path && req.file.path.startsWith('http') ? req.file.path : `/uploads/${req.file.filename}`)
      : `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(username)}`;

    const user = new User({
      username,
      email: email.toLowerCase(),
      password,
      avatar: avatarUrl,
      status: 'online',
    });

    await user.save();
    const tokens = generateTokens(user._id.toString(), user.email);

    res.status(201).json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        status: user.status,
        bio: user.bio,
        skills: user.skills,
        timezone: user.timezone,
      },
      ...tokens,
    });
  } catch (error: any) {
    logger.error(error, 'Register error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update status to online
    user.status = 'online';
    user.lastSeen = new Date();
    await user.save();

    const tokens = generateTokens(user._id.toString(), user.email);

    res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        status: user.status,
        bio: user.bio,
        skills: user.skills,
        timezone: user.timezone,
      },
      ...tokens,
    });
  } catch (error: any) {
    logger.error(error, 'Login error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const refreshToken = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' });
    }

    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { userId: string; email: string };
      const user = await User.findById(decoded.userId);
      if (!user) {
        return res.status(401).json({ error: 'User session not found' });
      }

      const tokens = generateTokens(user._id.toString(), user.email);
      res.json(tokens);
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
  } catch (error: any) {
    logger.error(error, 'Refresh token error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Mock Password Recovery
export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Don't leak exists status, return 200
      return res.json({ message: 'If the email exists, a reset link has been generated.' });
    }

    // Generate mock token valid for 1 hour
    const resetToken = jwt.sign({ userId: user._id.toString() }, env.JWT_SECRET, { expiresIn: '1h' });
    const resetLink = `${env.FRONTEND_URL}/reset-password?token=${resetToken}`;

    logger.info(`Password reset requested for ${email}. Link: ${resetLink}`);
    
    // For demo/dev purposes, send link directly in response
    res.json({
      message: 'Reset link generated successfully.',
      resetLink, // return reset link to simplify user experience in demo environment
    });
  } catch (error: any) {
    logger.error(error, 'Forgot password error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string };
      const user = await User.findById(decoded.userId);
      if (!user) {
        return res.status(400).json({ error: 'Invalid reset request' });
      }

      user.password = password;
      await user.save();

      res.json({ message: 'Password has been reset successfully.' });
    } catch (err) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }
  } catch (error: any) {
    logger.error(error, 'Reset password error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
