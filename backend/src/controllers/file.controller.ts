import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { FileModel } from '../models/File';
import { WorkspaceMember } from '../models/WorkspaceMember';
import { logger } from '../config/logger';

export const uploadFile = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId, channelId } = req.body;
    if (!workspaceId) {
      return res.status(400).json({ error: 'Workspace ID is required' });
    }

    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileUrl = req.file.path && req.file.path.startsWith('http') ? req.file.path : `/uploads/${req.file.filename}`;

    const newFile = new FileModel({
      workspace: workspaceId,
      channel: channelId || undefined,
      uploadedBy: req.userId,
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      url: fileUrl,
    });

    await newFile.save();

    const populated = await FileModel.findById(newFile._id)
      .populate('uploadedBy', '_id username avatar email');

    res.status(201).json(populated);
  } catch (error: any) {
    logger.error(error, 'UploadFile error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getWorkspaceFiles = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;

    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const files = await FileModel.find({ workspace: workspaceId })
      .populate('uploadedBy', '_id username email avatar')
      .populate('channel', '_id name')
      .sort({ createdAt: -1 });

    res.json(files);
  } catch (error: any) {
    logger.error(error, 'GetWorkspaceFiles error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
export const deleteFile = async (req: AuthRequest, res: Response) => {
  try {
    const { fileId } = req.params;
    const file = await FileModel.findById(fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    const membership = await WorkspaceMember.findOne({ workspace: file.workspace, user: req.userId });
    if (!membership || (membership.role !== 'owner' && membership.role !== 'admin' && file.uploadedBy.toString() !== req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await FileModel.findByIdAndDelete(fileId);
    res.json({ message: 'File record deleted successfully' });
  } catch (error: any) {
    logger.error(error, 'DeleteFile error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
