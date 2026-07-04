import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { User } from '../models/User';
import { logger } from '../config/logger';

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error: any) {
    logger.error(error, 'GetMe error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    const { username, bio, skills, timezone, status } = req.body;
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (username) user.username = username;
    if (bio !== undefined) user.bio = bio;
    if (skills !== undefined) {
      user.skills = Array.isArray(skills) 
        ? skills 
        : typeof skills === 'string' 
          ? skills.split(',').map((s: string) => s.trim()) 
          : [];
    }
    if (timezone) user.timezone = timezone;
    if (status) user.status = status;

    if (req.file) {
      user.avatar = req.file.path && req.file.path.startsWith('http') ? req.file.path : `/uploads/${req.file.filename}`;
    }

    user.lastSeen = new Date();
    await user.save();

    const responseUser = await User.findById(req.userId).select('-password');
    res.json(responseUser);
  } catch (error: any) {
    logger.error(error, 'UpdateProfile error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const searchUsers = async (req: AuthRequest, res: Response) => {
  try {
    const { query } = req.query;
    if (!query || typeof query !== 'string') {
      return res.json([]);
    }

    const users = await User.find({
      $and: [
        { _id: { $ne: req.userId } }, // Exclude current user
        {
          $or: [
            { username: { $regex: query, $options: 'i' } },
            { email: { $regex: query, $options: 'i' } }
          ]
        }
      ]
    })
    .select('_id username email avatar status bio')
    .limit(10);

    res.json(users);
  } catch (error: any) {
    logger.error(error, 'SearchUsers error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
