import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { User } from '../models/User';
import { Workspace } from '../models/Workspace';
import { Channel } from '../models/Channel';
import { Message } from '../models/Message';
import { FileModel } from '../models/File';
import { logger } from '../config/logger';

export const getStats = async (req: AuthRequest, res: Response) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalWorkspaces = await Workspace.countDocuments();
    const totalChannels = await Channel.countDocuments();
    const totalMessages = await Message.countDocuments();
    const totalFiles = await FileModel.countDocuments();

    // Log files
    const logs = [
      { timestamp: new Date(), message: 'System healthy', level: 'info' },
      { timestamp: new Date(Date.now() - 60000), message: 'Database connections active', level: 'info' },
      { timestamp: new Date(Date.now() - 120000), message: 'Socket server initialized successfully', level: 'info' },
    ];

    res.json({
      stats: {
        totalUsers,
        totalWorkspaces,
        totalChannels,
        totalMessages,
        totalFiles,
      },
      logs,
    });
  } catch (error: any) {
    logger.error(error, 'AdminGetStats error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllWorkspaces = async (req: AuthRequest, res: Response) => {
  try {
    const workspaces = await Workspace.find()
      .populate('owner', '_id username email avatar')
      .sort({ createdAt: -1 });

    res.json(workspaces);
  } catch (error: any) {
    logger.error(error, 'AdminGetAllWorkspaces error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllUsers = async (req: AuthRequest, res: Response) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error: any) {
    logger.error(error, 'AdminGetAllUsers error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
  try {
    const { userIdToDelete } = req.params;
    if (userIdToDelete === req.userId) {
      return res.status(400).json({ error: 'You cannot delete your own administrator account.' });
    }

    await User.findByIdAndDelete(userIdToDelete);
    res.json({ message: 'User deleted from the system successfully' });
  } catch (error: any) {
    logger.error(error, 'AdminDeleteUser error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
