import mongoose from 'mongoose';
import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { Message } from '../models/Message';
import { FileModel } from '../models/File';
import { User } from '../models/User';
import { Channel } from '../models/Channel';
import { CodeRoom } from '../models/CodeRoom';
import { WorkspaceMember } from '../models/WorkspaceMember';
import { logger } from '../config/logger';

export const globalSearch = async (req: AuthRequest, res: Response) => {
  try {
    const { query, workspaceId, type, authorId } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Search query is required' });
    }

    if (!workspaceId || !mongoose.Types.ObjectId.isValid(workspaceId as string)) {
      return res.status(400).json({ error: 'Valid Workspace ID is required for scoping search' });
    }

    // Verify user is member of workspace
    const member = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!member) {
      return res.status(403).json({ error: 'Access denied to this workspace' });
    }

    const searchRegex = new RegExp(query, 'i');
    
    let results: any = {
      messages: [],
      files: [],
      users: [],
      channels: [],
      coderooms: []
    };

    const searchAll = !type || type === 'all';

    // 1. Search Messages
    if (searchAll || type === 'messages') {
      // Find channels in this workspace
      const channels = await Channel.find({ workspace: workspaceId }).select('_id');
      const channelIds = channels.map(c => c._id);
      
      const msgQuery: any = { channel: { $in: channelIds }, content: searchRegex };
      if (authorId) msgQuery.sender = authorId;

      results.messages = await Message.find(msgQuery)
        .populate('sender', 'username avatar')
        .populate('channel', 'name')
        .sort({ createdAt: -1 })
        .limit(20);
    }

    // 2. Search Files
    if (searchAll || type === 'files') {
      const fileQuery: any = { workspace: workspaceId, filename: searchRegex };
      if (authorId) fileQuery.uploadedBy = authorId;

      results.files = await FileModel.find(fileQuery)
        .populate('uploadedBy', 'username avatar')
        .sort({ createdAt: -1 })
        .limit(20);
    }

    // 3. Search Users (Members of Workspace)
    if (searchAll || type === 'users') {
      const workspaceMembers = await WorkspaceMember.find({ workspace: workspaceId }).select('user');
      const userIds = workspaceMembers.map(m => m.user);

      results.users = await User.find({
        _id: { $in: userIds },
        $or: [
          { username: searchRegex },
          { email: searchRegex }
        ]
      }).select('username email avatar status bio').limit(20);
    }

    // 4. Search Channels
    if (searchAll || type === 'channels') {
      results.channels = await Channel.find({
        workspace: workspaceId,
        $or: [
          { name: searchRegex },
          { description: searchRegex }
        ]
      }).limit(20);
    }

    // 5. Search CodeRooms
    if (searchAll || type === 'coderooms') {
      results.coderooms = await CodeRoom.find({
        workspace: workspaceId,
        $or: [
          { name: searchRegex },
          { description: searchRegex },
          { code: searchRegex }
        ]
      }).populate('createdBy', 'username avatar').limit(20);
    }

    res.json(results);
  } catch (error: any) {
    logger.error(error, 'GlobalSearch error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
