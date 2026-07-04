export interface UserType {
  id: string;
  username: string;
  email: string;
  avatar: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  bio: string;
  skills: string[];
  timezone: string;
  role: 'user' | 'admin';
  lastSeen?: string;
}

export interface WorkspaceType {
  _id: string;
  name: string;
  description?: string;
  icon?: string;
  owner: { _id: string; username: string; email: string; avatar: string };
  createdAt?: string;
}

export interface ChannelType {
  _id: string;
  workspace: string;
  name: string;
  description?: string;
  type: 'public' | 'private' | 'read-only';
  createdAt?: string;
}

export interface MessageType {
  _id: string;
  channel?: string;
  codeRoom?: string;
  sender: { _id: string; username: string; email: string; avatar: string; status?: string; bio?: string };
  content: string;
  attachments: string[];
  reactions: ReactionType[];
  isPinned: boolean;
  isEdited: boolean;
  threadCount: number;
  createdAt: string;
}

export interface ReactionType {
  user: { _id: string; username: string };
  emoji: string;
}

export interface ThreadReplyType {
  _id: string;
  parentMessage: string;
  sender: { _id: string; username: string; email: string; avatar: string; status?: string; bio?: string };
  content: string;
  attachments: string[];
  reactions: ReactionType[];
  isEdited: boolean;
  createdAt: string;
}

export interface DMType {
  _id: string;
  sender: { _id: string; username: string; email: string; avatar: string; status?: string; bio?: string };
  recipient: { _id: string; username: string; email: string; avatar: string; status?: string; bio?: string };
  content: string;
  attachments: string[];
  reactions: ReactionType[];
  isPinned: boolean;
  isEdited: boolean;
  createdAt: string;
}

export interface DMConversationType {
  user: {
    _id: string;
    username: string;
    avatar: string;
    status: string;
    lastSeen?: string;
  };
  lastMessage: string;
  lastMessageDate: string;
  isSentByMe?: boolean;
}

export interface CodeRoomType {
  _id: string;
  workspace: string;
  name: string;
  description?: string;
  code: string;
  language: string;
  createdBy: { _id: string; username: string; avatar: string };
  createdAt?: string;
}

export interface TaskType {
  _id: string;
  workspace: string;
  title: string;
  description?: string;
  assignee?: { _id: string; username: string; avatar: string };
  dueDate?: string;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  createdBy: string;
  createdAt?: string;
}

export interface NotificationType {
  _id: string;
  recipient: string;
  sender: { _id: string; username: string; avatar: string };
  type: 'mention' | 'reply' | 'invite' | 'announcement';
  workspace?: { _id: string; name: string };
  channel?: { _id: string; name: string };
  message?: string;
  read: boolean;
  createdAt?: string;
}

export interface FileRecordType {
  _id: string;
  workspace: string;
  channel?: string;
  uploadedBy: { _id: string; username: string; email: string; avatar: string };
  filename: string;
  mimetype: string;
  size: number;
  url: string;
  createdAt?: string;
}

export interface WorkspaceMemberType {
  _id: string;
  workspace: string;
  user: UserType;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
}

export interface InvitationType {
  _id: string;
  workspace: { _id: string; name: string; description: string; icon: string };
  email: string;
  invitedBy: { _id: string; username: string; email: string; avatar: string };
  status: 'pending' | 'accepted' | 'rejected';
  token: string;
  expiresAt: string;
}

export interface DashboardMetricsType {
  totalMessagesToday: number;
  activeMembers: number;
  onlineMembers: number;
  filesShared: number;
}

export interface DashboardTasksOverviewType {
  todo: number;
  inProgress: number;
  review: number;
  done: number;
  total: number;
}

export interface DashboardDataType {
  metrics: DashboardMetricsType;
  recentFiles: FileRecordType[];
  tasksOverview: DashboardTasksOverviewType;
}

export type PresenceStatus = 'online' | 'away' | 'busy' | 'offline';
export type ChannelTypeEnum = 'public' | 'private' | 'read-only';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type ThemeMode = 'dark' | 'light' | 'cyberpunk';
