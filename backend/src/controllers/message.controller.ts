import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { Message } from '../models/Message';
import { Thread } from '../models/Thread';
import { Channel } from '../models/Channel';
import { WorkspaceMember } from '../models/WorkspaceMember';
import { Notification } from '../models/Notification';
import { User } from '../models/User';
import { FileModel } from '../models/File';
import { logger } from '../config/logger';
import { CodeRoom } from '../models/CodeRoom';

const checkChannelAccess = async (channelId: string, userId: string) => {
  const channel = await Channel.findById(channelId);
  if (!channel) return null;
  const member = await WorkspaceMember.findOne({ workspace: channel.workspace, user: userId });
  if (!member) return null;
  return { channel, member };
};

export const getMessages = async (req: AuthRequest, res: Response) => {
  try {
    const { channelId } = req.params;
    const { limit = '50', before } = req.query;

    const access = await checkChannelAccess(channelId, req.userId!);
    if (!access) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const query: any = { channel: channelId };
    if (before) {
      query.createdAt = { $lt: new Date(before as string) };
    }

    const messages = await Message.find(query)
      .populate('sender', '_id username email avatar status bio')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit as string, 10));

    // Client wants messages in chronological order
    res.json(messages.reverse());
  } catch (error: any) {
    logger.error(error, 'GetMessages error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createMessage = async (req: AuthRequest, res: Response) => {
  try {
    const { channelId } = req.params;
    const { content } = req.body;

    if (!content && (!req.files || (req.files as any[]).length === 0)) {
      return res.status(400).json({ error: 'Message content or attachments are required' });
    }

    const access = await checkChannelAccess(channelId, req.userId!);
    if (!access) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (access.channel.type === 'read-only' && access.member.role === 'member') {
      return res.status(403).json({ error: 'This channel is read-only for standard members' });
    }

    const attachments: string[] = [];
    if (req.files && Array.isArray(req.files)) {
      for (const file of req.files) {
        const fileUrl = file.path && file.path.startsWith('http') ? file.path : `/uploads/${file.filename}`;
        attachments.push(fileUrl);

        // Save File entry for workspace dashboard tracking
        const fileEntry = new FileModel({
          workspace: access.channel.workspace,
          channel: channelId,
          uploadedBy: req.userId,
          filename: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          url: fileUrl
        });
        await fileEntry.save();
      }
    }

    const message = new Message({
      channel: channelId,
      sender: req.userId,
      content: content || '',
      attachments,
    });

    await message.save();
    
    const populatedMessage = await Message.findById(message._id)
      .populate('sender', '_id username email avatar status bio');

    // Parse Mentions e.g. @username
    const mentionRegex = /@(\w+)/g;
    const matches = content ? content.match(mentionRegex) : null;
    if (matches) {
      for (const match of matches) {
        const username = match.slice(1);
        const user = await User.findOne({ username: { $regex: new RegExp(`^${username}$`, 'i') } });
        if (user && user._id.toString() !== req.userId) {
          const notif = new Notification({
            recipient: user._id,
            sender: req.userId,
            type: 'mention',
            workspace: access.channel.workspace,
            channel: channelId,
            message: message._id
          });
          await notif.save();
        }
      }
    }

    // Broadcast live event
    const io = req.app.get('io');
    if (io) {
      io.to(`channel:${channelId}`).emit('newMessage', populatedMessage);
    }

    res.status(201).json(populatedMessage);
  } catch (error: any) {
    logger.error(error, 'CreateMessage error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const editMessage = async (req: AuthRequest, res: Response) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Updated content is required' });
    }

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    if (message.sender.toString() !== req.userId) {
      return res.status(403).json({ error: 'You can only edit your own messages' });
    }

    message.content = content;
    message.isEdited = true;
    await message.save();

    const populated = await Message.findById(messageId)
      .populate('sender', '_id username email avatar status bio');

    const io = req.app.get('io');
    if (io) {
      io.to(`channel:${message.channel}`).emit('messageUpdated', populated);
    }

    res.json(populated);
  } catch (error: any) {
    logger.error(error, 'EditMessage error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteMessage = async (req: AuthRequest, res: Response) => {
  try {
    const { messageId } = req.params;
    const message = await Message.findById(messageId).populate('channel');
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    const channel = message.channel as any;
    const workspaceId = channel.workspace;

    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    const isOwnerOrAdmin = membership && (membership.role === 'owner' || membership.role === 'admin');
    const isAuthor = message.sender.toString() === req.userId;

    if (!isAuthor && !isOwnerOrAdmin) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await Message.findByIdAndDelete(messageId);
    await Thread.deleteMany({ parentMessage: messageId });

    const io = req.app.get('io');
    if (io) {
      io.to(`channel:${message.channel}`).emit('messageDeleted', { messageId, channelId: message.channel });
    }

    res.json({ message: 'Message deleted successfully' });
  } catch (error: any) {
    logger.error(error, 'DeleteMessage error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const reactToMessage = async (req: AuthRequest, res: Response) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;

    if (!emoji) {
      return res.status(400).json({ error: 'Emoji character is required' });
    }

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    const userId = req.userId as any;
    const existingIndex = message.reactions.findIndex(
      r => r.user.toString() === userId && r.emoji === emoji
    );

    if (existingIndex > -1) {
      // Toggle off (remove)
      message.reactions.splice(existingIndex, 1);
    } else {
      // Add reaction
      message.reactions.push({ user: userId, emoji });
    }

    await message.save();
    const populated = await Message.findById(messageId)
      .populate('sender', '_id username email avatar status bio')
      .populate('reactions.user', '_id username');

    const io = req.app.get('io');
    if (io) {
      io.to(`channel:${message.channel}`).emit('messageUpdated', populated);
    }

    res.json(populated);
  } catch (error: any) {
    logger.error(error, 'ReactToMessage error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const pinMessage = async (req: AuthRequest, res: Response) => {
  try {
    const { messageId } = req.params;
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    message.isPinned = !message.isPinned;
    await message.save();

    const populated = await Message.findById(messageId)
      .populate('sender', '_id username email avatar status bio');

    const io = req.app.get('io');
    if (io) {
      io.to(`channel:${message.channel}`).emit('messageUpdated', populated);
    }

    res.json({ message: `Message ${message.isPinned ? 'pinned' : 'unpinned'} successfully`, isPinned: message.isPinned });
  } catch (error: any) {
    logger.error(error, 'PinMessage error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Thread replies
export const getThreadReplies = async (req: AuthRequest, res: Response) => {
  try {
    const { messageId } = req.params;
    const replies = await Thread.find({ parentMessage: messageId })
      .populate('sender', '_id username email avatar status bio')
      .sort({ createdAt: 1 });

    res.json(replies);
  } catch (error: any) {
    logger.error(error, 'GetThreadReplies error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createThreadReply = async (req: AuthRequest, res: Response) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;

    if (!content && (!req.files || (req.files as any[]).length === 0)) {
      return res.status(400).json({ error: 'Reply content or attachments are required' });
    }

    const parentMessage = await Message.findById(messageId).populate('channel');
    if (!parentMessage) {
      return res.status(404).json({ error: 'Parent message not found' });
    }

    const channel = parentMessage.channel as any;
    const access = await checkChannelAccess(channel._id, req.userId!);
    if (!access) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const attachments: string[] = [];
    if (req.files && Array.isArray(req.files)) {
      for (const file of req.files) {
        const fileUrl = file.path && file.path.startsWith('http') ? file.path : `/uploads/${file.filename}`;
        attachments.push(fileUrl);

        const fileEntry = new FileModel({
          workspace: channel.workspace,
          channel: channel._id,
          uploadedBy: req.userId,
          filename: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          url: fileUrl
        });
        await fileEntry.save();
      }
    }

    const reply = new Thread({
      parentMessage: messageId,
      sender: req.userId,
      content: content || '',
      attachments,
    });

    await reply.save();

    // Increment thread count on parent message
    parentMessage.threadCount += 1;
    await parentMessage.save();

    const populatedReply = await Thread.findById(reply._id)
      .populate('sender', '_id username email avatar status bio');

    // Notify parent message owner of thread reply
    if (parentMessage.sender.toString() !== req.userId) {
      const notif = new Notification({
        recipient: parentMessage.sender,
        sender: req.userId,
        type: 'reply',
        workspace: channel.workspace,
        channel: channel._id,
        message: parentMessage._id
      });
      await notif.save();
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`channel:${channel._id}`).emit('newThreadReply', {
        parentMessageId: messageId,
        reply: populatedReply,
        threadCount: parentMessage.threadCount
      });
    }

    res.status(201).json(populatedReply);
  } catch (error: any) {
    logger.error(error, 'CreateThreadReply error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createCodeRoomMessage = async (req: AuthRequest, res: Response) => {
  try {
    const { roomId } = req.params;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    const room = await CodeRoom.findById(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Code Room not found' });
    }

    const membership = await WorkspaceMember.findOne({ workspace: room.workspace, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const message = new Message({
      codeRoom: roomId,
      sender: req.userId,
      content,
    });

    await message.save();

    const populated = await Message.findById(message._id)
      .populate('sender', '_id username email avatar status bio');

    // Broadcast live event to code room room
    const io = req.app.get('io');
    if (io) {
      io.to(`coderoom:${roomId}`).emit('newMessage', populated);
    }

    res.status(201).json(populated);
  } catch (error: any) {
    logger.error(error, 'CreateCodeRoomMessage error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
