import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { CodeRoom } from '../models/CodeRoom';
import { WorkspaceMember } from '../models/WorkspaceMember';
import { Message } from '../models/Message';
import { logger } from '../config/logger';

export const getCodeRooms = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;

    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const rooms = await CodeRoom.find({ workspace: workspaceId })
      .populate('createdBy', '_id username email avatar')
      .sort({ createdAt: -1 });

    res.json(rooms);
  } catch (error: any) {
    logger.error(error, 'GetCodeRooms error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createCodeRoom = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;
    const { name, description, code, language } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Code Room name is required' });
    }

    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const room = new CodeRoom({
      workspace: workspaceId,
      name,
      description: description || '',
      code: code || '// Start typing your code here...',
      language: language || 'javascript',
      createdBy: req.userId,
    });

    await room.save();
    
    const populated = await CodeRoom.findById(room._id)
      .populate('createdBy', '_id username email avatar');

    res.status(201).json(populated);
  } catch (error: any) {
    logger.error(error, 'CreateCodeRoom error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getCodeRoomDetails = async (req: AuthRequest, res: Response) => {
  try {
    const { roomId } = req.params;

    const room = await CodeRoom.findById(roomId).populate('createdBy', '_id username email avatar');
    if (!room) {
      return res.status(404).json({ error: 'Code Room not found' });
    }

    const membership = await WorkspaceMember.findOne({ workspace: room.workspace, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Load discussions inside the Code Room
    const discussions = await Message.find({ codeRoom: roomId })
      .populate('sender', '_id username email avatar status bio')
      .sort({ createdAt: 1 });

    res.json({
      room,
      discussions,
    });
  } catch (error: any) {
    logger.error(error, 'GetCodeRoomDetails error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateCodeRoom = async (req: AuthRequest, res: Response) => {
  try {
    const { roomId } = req.params;
    const { name, description, code, language } = req.body;

    const room = await CodeRoom.findById(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Code Room not found' });
    }

    const membership = await WorkspaceMember.findOne({ workspace: room.workspace, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (name) room.name = name;
    if (description !== undefined) room.description = description;
    if (code !== undefined) room.code = code;
    if (language) room.language = language;

    await room.save();
    
    const populated = await CodeRoom.findById(roomId)
      .populate('createdBy', '_id username email avatar');

    res.json(populated);
  } catch (error: any) {
    logger.error(error, 'UpdateCodeRoom error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
export const deleteCodeRoom = async (req: AuthRequest, res: Response) => {
  try {
    const { roomId } = req.params;

    const room = await CodeRoom.findById(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Code Room not found' });
    }

    const membership = await WorkspaceMember.findOne({ workspace: room.workspace, user: req.userId });
    if (!membership || (membership.role !== 'owner' && membership.role !== 'admin' && room.createdBy.toString() !== req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Delete messages in this room
    await Message.deleteMany({ codeRoom: roomId });
    await CodeRoom.findByIdAndDelete(roomId);

    res.json({ message: 'Code Room deleted successfully' });
  } catch (error: any) {
    logger.error(error, 'DeleteCodeRoom error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
