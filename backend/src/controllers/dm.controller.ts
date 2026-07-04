import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { DirectMessage } from '../models/DirectMessage';
import { User } from '../models/User';
import { FileModel } from '../models/File';
import { logger } from '../config/logger';
import mongoose from 'mongoose';
import { getSocketIdByUserId } from '../config/socket';

export const getConversations = async (req: AuthRequest, res: Response) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);

    // Aggregate to find unique interlocutors and their latest message
    const conversations = await DirectMessage.aggregate([
      {
        $match: {
          $or: [{ sender: userId }, { recipient: userId }]
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$sender', userId] },
              '$recipient',
              '$sender'
            ]
          },
          lastMessage: { $first: '$content' },
          lastMessageDate: { $first: '$createdAt' },
          sender: { $first: '$sender' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $project: {
          _id: 0,
          user: {
            _id: '$user._id',
            username: '$user.username',
            avatar: '$user.avatar',
            status: '$user.status',
            lastSeen: '$user.lastSeen'
          },
          lastMessage: 1,
          lastMessageDate: 1,
          isSentByMe: { $eq: ['$sender', userId] }
        }
      },
      {
        $sort: { lastMessageDate: -1 }
      }
    ]);

    res.json(conversations);
  } catch (error: any) {
    logger.error(error, 'GetConversations error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getDMs = async (req: AuthRequest, res: Response) => {
  try {
    const { userId: otherUserId } = req.params;
    const { limit = '50', before } = req.query;
    const myId = req.userId;

    const query: any = {
      $or: [
        { sender: myId, recipient: otherUserId },
        { sender: otherUserId, recipient: myId }
      ]
    };

    if (before) {
      query.createdAt = { $lt: new Date(before as string) };
    }

    const messages = await DirectMessage.find(query)
      .populate('sender', '_id username email avatar status bio')
      .populate('recipient', '_id username email avatar status bio')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit as string, 10));

    res.json(messages.reverse());
  } catch (error: any) {
    logger.error(error, 'GetDMs error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const sendDM = async (req: AuthRequest, res: Response) => {
  try {
    const { userId: recipientId } = req.params;
    const { content } = req.body;

    if (!content && (!req.files || (req.files as any[]).length === 0)) {
      return res.status(400).json({ error: 'Message content or attachments are required' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ error: 'Recipient user not found' });
    }

    const attachments: string[] = [];
    if (req.files && Array.isArray(req.files)) {
      for (const file of req.files) {
        const fileUrl = file.path && file.path.startsWith('http') ? file.path : `/uploads/${file.filename}`;
        attachments.push(fileUrl);
      }
    }

    const dm = new DirectMessage({
      sender: req.userId,
      recipient: recipientId,
      content: content || '',
      attachments,
    });

    await dm.save();

    const populated = await DirectMessage.findById(dm._id)
      .populate('sender', '_id username email avatar status bio')
      .populate('recipient', '_id username email avatar status bio');

    const io = req.app.get('io');
    if (io) {
      const recipientSocket = getSocketIdByUserId(recipientId);
      const senderSocket = getSocketIdByUserId(req.userId!);
      if (recipientSocket) io.to(recipientSocket).emit('newDM', populated);
      if (senderSocket) io.to(senderSocket).emit('newDM', populated);
    }

    res.status(201).json(populated);
  } catch (error: any) {
    logger.error(error, 'SendDM error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const editDM = async (req: AuthRequest, res: Response) => {
  try {
    const { dmId } = req.params;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const dm = await DirectMessage.findById(dmId);
    if (!dm) {
      return res.status(404).json({ error: 'Direct Message not found' });
    }

    if (dm.sender.toString() !== req.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    dm.content = content;
    dm.isEdited = true;
    await dm.save();

    const populated = await DirectMessage.findById(dmId)
      .populate('sender', '_id username email avatar status bio')
      .populate('recipient', '_id username email avatar status bio');

    const io = req.app.get('io');
    if (io) {
      const recipientSocket = getSocketIdByUserId(dm.recipient.toString());
      const senderSocket = getSocketIdByUserId(dm.sender.toString());
      if (recipientSocket) io.to(recipientSocket).emit('dmUpdated', populated);
      if (senderSocket) io.to(senderSocket).emit('dmUpdated', populated);
    }

    res.json(populated);
  } catch (error: any) {
    logger.error(error, 'EditDM error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteDM = async (req: AuthRequest, res: Response) => {
  try {
    const { dmId } = req.params;
    const dm = await DirectMessage.findById(dmId);
    if (!dm) {
      return res.status(404).json({ error: 'Direct Message not found' });
    }

    if (dm.sender.toString() !== req.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await DirectMessage.findByIdAndDelete(dmId);

    const io = req.app.get('io');
    if (io) {
      const recipientSocket = getSocketIdByUserId(dm.recipient.toString());
      const senderSocket = getSocketIdByUserId(dm.sender.toString());
      if (recipientSocket) io.to(recipientSocket).emit('dmDeleted', { dmId, otherUserId: dm.sender });
      if (senderSocket) io.to(senderSocket).emit('dmDeleted', { dmId, otherUserId: dm.recipient });
    }

    res.json({ message: 'Direct Message deleted' });
  } catch (error: any) {
    logger.error(error, 'DeleteDM error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
