import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { Task } from '../models/Task';
import { WorkspaceMember } from '../models/WorkspaceMember';
import { logger } from '../config/logger';

export const getTasks = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;

    // Verify membership
    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const tasks = await Task.find({ workspace: workspaceId })
      .populate('assignee', '_id username email avatar status')
      .populate('createdBy', '_id username email avatar')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error: any) {
    logger.error(error, 'GetTasks error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createTask = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;
    const { title, description, assigneeId, dueDate, status } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    // Verify membership
    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const task = new Task({
      workspace: workspaceId,
      title,
      description: description || '',
      assignee: assigneeId || undefined,
      dueDate: dueDate || undefined,
      status: status || 'todo',
      createdBy: req.userId,
    });

    await task.save();
    
    const populated = await Task.findById(task._id)
      .populate('assignee', '_id username email avatar status')
      .populate('createdBy', '_id username email avatar');

    res.status(201).json(populated);
  } catch (error: any) {
    logger.error(error, 'CreateTask error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateTask = async (req: AuthRequest, res: Response) => {
  try {
    const { taskId } = req.params;
    const { title, description, assigneeId, dueDate, status } = req.body;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Verify membership
    const membership = await WorkspaceMember.findOne({ workspace: task.workspace, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (assigneeId !== undefined) task.assignee = assigneeId || undefined;
    if (dueDate !== undefined) task.dueDate = dueDate || undefined;
    if (status) task.status = status;

    await task.save();

    const populated = await Task.findById(taskId)
      .populate('assignee', '_id username email avatar status')
      .populate('createdBy', '_id username email avatar');

    res.json(populated);
  } catch (error: any) {
    logger.error(error, 'UpdateTask error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteTask = async (req: AuthRequest, res: Response) => {
  try {
    const { taskId } = req.params;
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Verify membership
    const membership = await WorkspaceMember.findOne({ workspace: task.workspace, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await Task.findByIdAndDelete(taskId);
    res.json({ message: 'Task deleted successfully' });
  } catch (error: any) {
    logger.error(error, 'DeleteTask error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
