import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { Workspace } from '../models/Workspace';
import { WorkspaceMember } from '../models/WorkspaceMember';
import { Channel } from '../models/Channel';
import { Invitation } from '../models/Invitation';
import { User } from '../models/User';
import { Message } from '../models/Message';
import { FileModel } from '../models/File';
import { Task } from '../models/Task';
import crypto from 'crypto';
import { logger } from '../config/logger';
import { env } from '../config/env';

export const createWorkspace = async (req: AuthRequest, res: Response) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Workspace name is required' });
    }

    const iconUrl = req.file 
      ? (req.file.path && req.file.path.startsWith('http') ? req.file.path : `/uploads/${req.file.filename}`) 
      : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`;

    const workspace = new Workspace({
      name,
      description,
      icon: iconUrl,
      owner: req.userId,
    });

    await workspace.save();

    // Add owner as member
    const ownerMember = new WorkspaceMember({
      workspace: workspace._id,
      user: req.userId,
      role: 'owner',
    });
    await ownerMember.save();

    // Create default channels
    const defaultChannels = [
      { workspace: workspace._id, name: 'general', description: 'General announcements and chit-chat' },
      { workspace: workspace._id, name: 'backend', description: 'Backend development talks' },
      { workspace: workspace._id, name: 'frontend', description: 'Frontend development talks' },
      { workspace: workspace._id, name: 'announcements', description: 'Read-only workspace updates', type: 'read-only' as const }
    ];

    await Channel.insertMany(defaultChannels);

    res.status(201).json(workspace);
  } catch (error: any) {
    logger.error(error, 'CreateWorkspace error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getWorkspaces = async (req: AuthRequest, res: Response) => {
  try {
    // Find all workspace memberships for user
    const memberships = await WorkspaceMember.find({ user: req.userId }).populate({
      path: 'workspace',
      populate: { path: 'owner', select: '_id username email avatar' }
    });

    const workspaces = memberships
      .filter(m => m.workspace !== null)
      .map(m => ({
        workspace: m.workspace,
        role: m.role,
        joinedAt: m.joinedAt,
      }));

    res.json(workspaces);
  } catch (error: any) {
    logger.error(error, 'GetWorkspaces error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getWorkspaceDetails = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;

    // Check membership
    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'You are not a member of this workspace' });
    }

    const workspace = await Workspace.findById(workspaceId).populate('owner', '_id username email avatar');
    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    const channels = await Channel.find({ workspace: workspaceId });
    const members = await WorkspaceMember.find({ workspace: workspaceId }).populate('user', '_id username email avatar status bio skills timezone lastSeen');

    res.json({
      workspace,
      myRole: membership.role,
      channels,
      members,
    });
  } catch (error: any) {
    logger.error(error, 'GetWorkspaceDetails error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateWorkspace = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;
    const { name, description } = req.body;

    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership || (membership.role !== 'owner' && membership.role !== 'admin')) {
      return res.status(403).json({ error: 'Only owners and admins can update workspaces' });
    }

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (name) workspace.name = name;
    if (description !== undefined) workspace.description = description;

    if (req.file) {
      workspace.icon = req.file.path && req.file.path.startsWith('http') ? req.file.path : `/uploads/${req.file.filename}`;
    }

    await workspace.save();
    res.json(workspace);
  } catch (error: any) {
    logger.error(error, 'UpdateWorkspace error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteWorkspace = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (workspace.owner.toString() !== req.userId) {
      return res.status(403).json({ error: 'Only the workspace owner can delete it' });
    }

    // Get channels BEFORE deleting them to clean up messages
    const channels = await Channel.find({ workspace: workspaceId }).select('_id');
    const channelIds = channels.map(c => c._id);
    
    // Delete members, channels, invitations, tasks, files, messages
    await WorkspaceMember.deleteMany({ workspace: workspaceId });
    await Channel.deleteMany({ workspace: workspaceId });
    await Invitation.deleteMany({ workspace: workspaceId });
    await Task.deleteMany({ workspace: workspaceId });
    await FileModel.deleteMany({ workspace: workspaceId });
    await Message.deleteMany({ channel: { $in: channelIds } });
    
    await Workspace.findByIdAndDelete(workspaceId);

    res.json({ message: 'Workspace deleted successfully' });
  } catch (error: any) {
    logger.error(error, 'DeleteWorkspace error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const inviteMember = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership || (membership.role !== 'owner' && membership.role !== 'admin')) {
      return res.status(403).json({ error: 'Only owners and admins can invite members' });
    }

    // Check if user is already a member
    const targetUser = await User.findOne({ email: email.toLowerCase() });
    if (targetUser) {
      const alreadyMember = await WorkspaceMember.findOne({ workspace: workspaceId, user: targetUser._id });
      if (alreadyMember) {
        return res.status(400).json({ error: 'User is already a member of this workspace' });
      }
    }

    // Check existing pending invitation
    const existingInvite = await Invitation.findOne({ 
      workspace: workspaceId, 
      email: email.toLowerCase(), 
      status: 'pending' 
    });

    if (existingInvite) {
      return res.json({ 
        message: 'A pending invitation has already been sent to this user',
        invite: existingInvite
      });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

    const invite = new Invitation({
      workspace: workspaceId,
      email: email.toLowerCase(),
      invitedBy: req.userId,
      status: 'pending',
      token,
      expiresAt,
    });

    await invite.save();
    
    // For testing/mock purposes, return the invite token so frontend can complete the flow
    res.status(201).json({
      message: 'Invitation created successfully',
      invite,
      inviteUrl: `${env.FRONTEND_URL}/workspaces/join?token=${token}`
    });
  } catch (error: any) {
    logger.error(error, 'InviteMember error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getInvitation = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const invite = await Invitation.findOne({ token, status: 'pending' })
      .populate('workspace', 'name description icon')
      .populate('invitedBy', 'username email avatar');

    if (!invite || invite.expiresAt < new Date()) {
      return res.status(404).json({ error: 'Invitation link invalid or expired' });
    }

    res.json(invite);
  } catch (error: any) {
    logger.error(error, 'GetInvitation error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const acceptInvitation = async (req: AuthRequest, res: Response) => {
  try {
    const { token } = req.params;
    const invite = await Invitation.findOne({ token, status: 'pending' });

    if (!invite || invite.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Invitation invalid or expired' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check already member
    const alreadyMember = await WorkspaceMember.findOne({ workspace: invite.workspace, user: user._id });
    if (alreadyMember) {
      invite.status = 'accepted';
      await invite.save();
      return res.json({ message: 'You are already a member of this workspace', workspaceId: invite.workspace });
    }

    const newMember = new WorkspaceMember({
      workspace: invite.workspace,
      user: user._id,
      role: 'member',
    });

    await newMember.save();
    
    invite.status = 'accepted';
    await invite.save();

    res.json({ message: 'Successfully joined workspace', workspaceId: invite.workspace });
  } catch (error: any) {
    logger.error(error, 'AcceptInvitation error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getWorkspaceDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId } = req.params;

    // Verify membership
    const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.userId });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Find channels in this workspace to fetch message statistics
    const channels = await Channel.find({ workspace: workspaceId }).select('_id');
    const channelIds = channels.map(c => c._id);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Stats
    const totalMessagesToday = await Message.countDocuments({
      channel: { $in: channelIds },
      createdAt: { $gte: today }
    });

    const activeMembersCount = await WorkspaceMember.countDocuments({ workspace: workspaceId });
    
    const members = await WorkspaceMember.find({ workspace: workspaceId }).populate('user', 'status lastSeen');
    const onlineMembersCount = members.filter((m: any) => m.user && m.user.status === 'online').length;

    const filesCount = await FileModel.countDocuments({ workspace: workspaceId });

    // Recent shared files
    const recentFiles = await FileModel.find({ workspace: workspaceId })
      .populate('uploadedBy', 'username email avatar')
      .sort({ createdAt: -1 })
      .limit(5);

    // Task breakdown
    const tasks = await Task.find({ workspace: workspaceId });
    const todoTasks = tasks.filter(t => t.status === 'todo').length;
    const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
    const reviewTasks = tasks.filter(t => t.status === 'review').length;
    const doneTasks = tasks.filter(t => t.status === 'done').length;

    res.json({
      metrics: {
        totalMessagesToday,
        activeMembers: activeMembersCount,
        onlineMembers: onlineMembersCount,
        filesShared: filesCount,
      },
      recentFiles,
      tasksOverview: {
        todo: todoTasks,
        inProgress: inProgressTasks,
        review: reviewTasks,
        done: doneTasks,
        total: tasks.length
      }
    });
  } catch (error: any) {
    logger.error(error, 'GetWorkspaceDashboard error');
    res.status(500).json({ error: 'Internal server error' });
  }
};
