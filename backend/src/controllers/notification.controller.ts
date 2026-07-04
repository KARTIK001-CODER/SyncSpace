import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { Notification } from '../models/Notification';
import { logger } from '../config/logger';

export const getNotifications = async (req: AuthRequest, res: Response) => {
  try {
    const notifications = await Notification.find({ recipient: req.userId, read: false })
      .populate('sender', '_id username avatar')
      .populate('workspace', '_id name')
      .populate('channel', '_id name')
      .sort({ createdAt: -1 });

    res.json(notifications);
  } catch (error: any) {
    logger.error(error, 'GetNotifications error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const markAllRead = async (req: AuthRequest, res: Response) => {
  try {
    await Notification.updateMany(
      { recipient: req.userId, read: false },
      { $set: { read: true } }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (error: any) {
    logger.error(error, 'MarkAllRead error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
