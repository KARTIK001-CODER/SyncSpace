import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { Channel } from '../models/Channel';
import { WorkspaceMember } from '../models/WorkspaceMember';
import { Message } from '../models/Message';
import { logger } from '../config/logger';

const checkAdminOrOwner = async (workspaceId: string, userId: string): Promise<boolean> => {
  const member = await WorkspaceMember.findOne({ workspace: workspaceId, user: userId });
  return !!member && (member.role === 'owner' || member.role === 'admin');
};

export const createChannel = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;
    const { name, description, type } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Channel name is required' });
    }

    const hasPermission = await checkAdminOrOwner(workspaceId, req.userId!);
    if (!hasPermission) {
      return res.status(403).json({ error: 'Only workspace owners and admins can create channels' });
    }

    // Clean name
    const cleanName = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-_]/g, '');

    const channel = new Channel({
      workspace: workspaceId,
      name: cleanName,
      description,
      type: type || 'public',
    });

    await channel.save();
    res.status(201).json(channel);
  } catch (error: any) {
    logger.error(error, 'CreateChannel error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getChannels = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;
    
    // Check membership
    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const channels = await Channel.find({ workspace: workspaceId });
    res.json(channels);
  } catch (error: any) {
    logger.error(error, 'GetChannels error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateChannel = async (req: AuthRequest, res: Response) => {
  try {
    const { channelId } = req.params;
    const { name, description, type } = req.body;

    const channel = await Channel.findById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const hasPermission = await checkAdminOrOwner(channel.workspace.toString(), req.userId!);
    if (!hasPermission) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (name) channel.name = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-_]/g, '');
    if (description !== undefined) channel.description = description;
    if (type) channel.type = type;

    await channel.save();
    res.json(channel);
  } catch (error: any) {
    logger.error(error, 'UpdateChannel error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteChannel = async (req: AuthRequest, res: Response) => {
  try {
    const { channelId } = req.params;

    const channel = await Channel.findById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const hasPermission = await checkAdminOrOwner(channel.workspace.toString(), req.userId!);
    if (!hasPermission) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Block deleting general
    if (channel.name === 'general') {
      return res.status(400).json({ error: 'The #general channel cannot be deleted' });
    }

    // Delete messages and channel
    await Message.deleteMany({ channel: channelId });
    await Channel.findByIdAndDelete(channelId);

    res.json({ message: 'Channel deleted successfully' });
  } catch (error: any) {
    logger.error(error, 'DeleteChannel error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
