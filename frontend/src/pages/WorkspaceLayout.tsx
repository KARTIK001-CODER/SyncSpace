import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import axios from 'axios';
import { 
  Plus, Terminal, Hash, Code, CheckSquare, 
  Settings, ShieldAlert, LogOut, 
  Bell, Activity, Users, Info, Search
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';

export const WorkspaceLayout: React.FC = () => {
  const { user, logout, updateUser } = useAuth();
  const { onlineUsers, changePresenceStatus } = useSocket();
  const { workspaceId, channelId, userId: dmUserId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [dmConversations, setDmConversations] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  const [newWsName, setNewWsName] = useState('');
  const [newWsDesc, setNewWsDesc] = useState('');
  const [newChanName, setNewChanName] = useState('');
  const [newChanDesc, setNewChanDesc] = useState('');
  const [newChanType, setNewChanType] = useState<'public' | 'private' | 'read-only'>('public');
  const [inviteEmail, setInviteEmail] = useState('');
  const [generatedInviteLink, setGeneratedInviteLink] = useState('');

  const fetchWorkspaces = async () => {
    try {
      const res = await axios.get('/api/workspaces');
      setWorkspaces(res.data);
      if ((!workspaceId || workspaceId === 'undefined') && res.data.length > 0) {
        navigate(`/workspace/${res.data[0].workspace._id}`);
      }
    } catch {}
  };

  const fetchDMs = async () => {
    try {
      const res = await axios.get('/api/direct-messages/conversations');
      setDmConversations(res.data);
    } catch {}
  };

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('/api/notifications');
      setNotifications(res.data);
    } catch {}
  };

  useEffect(() => { fetchWorkspaces(); }, []);
  useEffect(() => { fetchDMs(); fetchNotifications(); }, []);

  useEffect(() => {
    if (!workspaceId || workspaceId === 'undefined') return;
    (async () => {
      try {
        const res = await axios.get(`/api/workspaces/${workspaceId}`);
        setActiveWorkspace(res.data.workspace);
        setChannels(res.data.channels);
      } catch {
        navigate('/');
      }
    })();
  }, [workspaceId]);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    try {
      const res = await axios.post('/api/workspaces', { name: newWsName, description: newWsDesc });
      setNewWsName(''); setNewWsDesc('');
      setIsWorkspaceModalOpen(false);
      fetchWorkspaces();
      navigate(`/workspace/${res.data._id}`);
    } catch {}
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChanName.trim() || !workspaceId) return;
    try {
      const res = await axios.post(`/api/channels/workspace/${workspaceId}`, {
        name: newChanName, description: newChanDesc, type: newChanType,
      });
      setNewChanName(''); setNewChanDesc(''); setNewChanType('public');
      setIsChannelModalOpen(false);
      const detailRes = await axios.get(`/api/workspaces/${workspaceId}`);
      setChannels(detailRes.data.channels);
      navigate(`/workspace/${workspaceId}/channel/${res.data._id}`);
    } catch {}
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !workspaceId) return;
    try {
      const res = await axios.post(`/api/workspaces/${workspaceId}/invite`, { email: inviteEmail });
      setGeneratedInviteLink(res.data.inviteUrl || '');
      setInviteEmail('');
    } catch {}
  };

  const markAllNotificationsAsRead = async () => {
    try {
      await axios.post('/api/notifications/read-all');
      setNotifications([]);
    } catch {}
  };

  const presenceColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-brand-neon';
      case 'away': return 'bg-brand-amber';
      case 'busy': return 'bg-brand-rose';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-dark-bg text-slate-100 font-sans">
      
      {/* ─── Workspace Sidebar ─── */}
      <div className="w-[68px] bg-dark-panel/80 border-r border-dark-border flex flex-col items-center py-3 shrink-0 z-20">
        
        <Link to="/" className="h-9 w-9 rounded-lg gradient-brand flex items-center justify-center shadow-lg shadow-brand-purple/20 mb-3">
          <Terminal size={18} className="text-white" />
        </Link>
        
        <div className="w-6 h-px bg-slate-800/60 mb-3" />

        <div className="flex-1 w-full overflow-y-auto flex flex-col items-center gap-2 px-2">
          {workspaces.map((w: any) => {
            const isActive = w.workspace._id === workspaceId;
            return (
              <Link
                key={w.workspace._id}
                to={`/workspace/${w.workspace._id}`}
                title={w.workspace.name}
                className={`relative h-9 w-9 rounded-lg overflow-hidden flex items-center justify-center text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'ring-1 ring-white/20 bg-white/[0.06] shadow-sm'
                    : 'opacity-50 hover:opacity-90 bg-slate-900/50 hover:bg-slate-800/50'
                }`}
              >
                {w.workspace.icon && !w.workspace.icon.endsWith('.svg') && !w.workspace.icon.includes('/initials') ? (
                  <img src={w.workspace.icon} alt={w.workspace.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-slate-300 text-xs">{w.workspace.name.substring(0, 2).toUpperCase()}</span>
                )}
                {isActive && <div className="absolute left-0 top-1/4 bottom-1/4 w-0.5 bg-brand-cyan rounded-full" />}
              </Link>
            );
          })}

          <button
            onClick={() => setIsWorkspaceModalOpen(true)}
            className="h-9 w-9 rounded-lg border border-dashed border-slate-700/50 flex items-center justify-center text-slate-500 hover:text-brand-cyan hover:border-brand-cyan/50 transition-all cursor-pointer bg-slate-900/30"
            title="Create Workspace"
          >
            <Plus size={16} />
          </button>
        </div>

        {/* Profile */}
        <div className="relative mt-auto pt-3">
          <button
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="h-9 w-9 rounded-lg overflow-hidden border border-slate-700/30 subtle-hover cursor-pointer relative"
          >
            <img src={user?.avatar} alt="" className="h-full w-full object-cover" />
            <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-[2px] border-dark-panel ${presenceColor(onlineUsers[user?.id || ''] || user?.status || 'offline')}`} />
          </button>

          {profileDropdownOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setProfileDropdownOpen(false)} />
              <div className="absolute bottom-12 left-0 w-56 rounded-xl glass-panel p-1.5 z-30 shadow-2xl animate-slide-up">
                <div className="px-3 py-2.5 border-b border-slate-700/30 mb-1.5">
                  <div className="font-semibold text-sm text-slate-200">{user?.username}</div>
                  <div className="text-xs text-slate-500 truncate">{user?.email}</div>
                  <div className="text-[10px] gradient-text font-semibold mt-1">{user?.role} profile</div>
                </div>

                <div className="px-3 py-1 text-[10px] uppercase text-slate-500 font-semibold tracking-wider">Set status</div>
                <div className="grid grid-cols-4 gap-1 p-1 mb-1.5">
                  {(['online', 'away', 'busy', 'offline'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => { changePresenceStatus(s); updateUser({ status: s }); }}
                      className={`text-[11px] py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                        s === 'online' ? 'bg-brand-neon/10 hover:bg-brand-neon/20 text-brand-neon' :
                        s === 'away' ? 'bg-brand-amber/10 hover:bg-brand-amber/20 text-brand-amber' :
                        s === 'busy' ? 'bg-brand-rose/10 hover:bg-brand-rose/20 text-brand-rose' :
                        'bg-slate-700/20 hover:bg-slate-700/40 text-slate-400'
                      }`}
                    >
                      {s === 'online' ? 'Online' : s === 'away' ? 'Away' : s === 'busy' ? 'Busy' : 'Off'}
                    </button>
                  ))}
                </div>

                <Link
                  to={workspaceId ? `/workspace/${workspaceId}/settings` : '#'}
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] rounded-lg transition-colors"
                >
                  <Settings size={14} />
                  <span>Profile Settings</span>
                </Link>

                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-brand-rose hover:text-brand-rose/80 hover:bg-brand-rose/[0.06] rounded-lg transition-colors"
                  >
                    <ShieldAlert size={14} />
                    <span>Global Admin Panel</span>
                  </Link>
                )}

                <button
                  onClick={() => { logout(); navigate('/login'); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-950/20 hover:text-red-300 rounded-lg transition-colors text-left mt-0.5"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ─── Navigation Panel ─── */}
      <div className="w-60 bg-dark-panel/60 border-r border-dark-border flex flex-col shrink-0 z-10">
        
        {/* Workspace Title bar */}
        <div className="h-14 border-b border-slate-800/40 px-4 flex items-center justify-between shrink-0">
          {activeWorkspace ? (
            <>
              <Link to={`/workspace/${workspaceId}`} className="flex flex-col text-left min-w-0">
                <span className="font-semibold text-sm text-slate-100 truncate">{activeWorkspace.name}</span>
                <span className="text-[10px] text-slate-500 tracking-wider">Dashboard</span>
              </Link>
              <button
                onClick={() => { setGeneratedInviteLink(''); setIsInviteModalOpen(true); }}
                className="p-1.5 rounded-lg hover:bg-white/[0.06] text-slate-500 hover:text-brand-cyan transition-colors cursor-pointer"
                title="Invite Members"
              >
                <Users size={15} />
              </button>
            </>
          ) : (
            <div className="flex items-center text-slate-500 text-sm gap-2">
              <div className="h-4 w-4 animate-pulse rounded bg-slate-700/50" />
              <span>Loading...</span>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-5">
          
          {/* Actions */}
          <div className="space-y-0.5">
            <NavItem to={`/workspace/${workspaceId}`} icon={Activity} label="Dashboard" exact current={location.pathname} />
            <NavItem to={`/workspace/${workspaceId}/tasks`} icon={CheckSquare} label="Sprint Tasks" exact current={location.pathname} />
            <NavItem to={`/workspace/${workspaceId}/coderooms`} icon={Code} label="Code Rooms" prefix current={location.pathname} />
            <NavItem to={`/workspace/${workspaceId}/search`} icon={Search} label="Global Search" exact current={location.pathname} />
          </div>

          {/* Channels */}
          <div>
            <div className="flex items-center justify-between px-3 mb-1.5">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.12em]">Channels</span>
              <button
                onClick={() => setIsChannelModalOpen(true)}
                className="p-1 rounded text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] transition-colors cursor-pointer"
                title="Create Channel"
              >
                <Plus size={13} />
              </button>
            </div>
            <div className="space-y-0.5">
              {channels.map((chan: any) => {
                const isActive = chan._id === channelId;
                return (
                  <Link
                    key={chan._id}
                    to={`/workspace/${workspaceId}/channel/${chan._id}`}
                    className={`flex items-center justify-between px-3 py-1 rounded-lg text-sm group subtle-hover ${
                      isActive ? 'bg-white/[0.07] text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Hash size={13} className={isActive ? 'text-brand-cyan' : 'text-slate-500 shrink-0'} />
                      <span className="truncate">{chan.name}</span>
                    </div>
                    {chan.type === 'read-only' && (
                      <span className="text-[7px] uppercase tracking-wider text-slate-500 bg-slate-800/50 px-1 py-0.5 rounded border border-slate-700/30">RO</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* DMs */}
          <div>
            <div className="flex items-center justify-between px-3 mb-1.5">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.12em]">Direct Messages</span>
            </div>
            <div className="space-y-0.5">
              {dmConversations.map((dm: any) => {
                const isActive = dm.user._id === dmUserId;
                const status = onlineUsers[dm.user._id] || dm.user.status || 'offline';
                return (
                  <Link
                    key={dm.user._id}
                    to={`/workspace/${workspaceId}/dm/${dm.user._id}`}
                    className={`flex items-center gap-2 px-3 py-1 rounded-lg text-sm subtle-hover ${
                      isActive ? 'bg-white/[0.07] text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="h-5 w-5 rounded-full overflow-hidden bg-slate-800">
                        <img src={dm.user.avatar} alt="" className="h-full w-full object-cover" />
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border-[1.5px] border-dark-panel ${presenceColor(status)}`} />
                    </div>
                    <span className="truncate">{dm.user.username}</span>
                  </Link>
                );
              })}
              {dmConversations.length === 0 && (
                <div className="px-3 py-2 text-xs text-slate-500 flex items-center gap-1.5">
                  <Info size={12} />
                  <span>No conversations yet</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Notifications Footer */}
        <div className="mt-auto border-t border-slate-800/40 px-3 py-2.5 bg-slate-900/20 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Bell size={15} className="text-slate-500" />
              {notifications.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 bg-brand-cyan text-[8px] font-bold rounded-full flex items-center justify-center ring-2 ring-dark-panel text-white">
                  {notifications.length > 9 ? '9+' : notifications.length}
                </span>
              )}
            </div>
            <span className="text-xs text-slate-500">Alerts</span>
          </div>
          {notifications.length > 0 ? (
            <button onClick={markAllNotificationsAsRead} className="text-[10px] font-medium text-brand-purple hover:text-brand-purple/80 transition-colors cursor-pointer">
              Clear
            </button>
          ) : (
            <span className="text-[10px] text-slate-600">None</span>
          )}
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <div className="flex-1 min-w-0 bg-dark-bg flex flex-col relative">
        <Outlet />
      </div>

      {/* ─── Modals ─── */}
      <Modal isOpen={isWorkspaceModalOpen} onClose={() => setIsWorkspaceModalOpen(false)} title="Create Workspace">
        <form onSubmit={handleCreateWorkspace}>
          <Input label="Workspace Name" placeholder="e.g. Product Design" value={newWsName} onChange={(e) => setNewWsName(e.target.value)} required />
          <Input label="Description" placeholder="What's this workspace for?" value={newWsDesc} onChange={(e) => setNewWsDesc(e.target.value)} />
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="ghost" type="button" onClick={() => setIsWorkspaceModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isChannelModalOpen} onClose={() => setIsChannelModalOpen(false)} title="Create Channel">
        <form onSubmit={handleCreateChannel}>
          <Input label="Channel Name" placeholder="e.g. backend-api" value={newChanName} onChange={(e) => setNewChanName(e.target.value)} required />
          <Input label="Description" placeholder="Topic of discussion" value={newChanDesc} onChange={(e) => setNewChanDesc(e.target.value)} />
          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Channel Type</label>
            <select
              value={newChanType}
              onChange={(e: any) => setNewChanType(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-brand-cyan/50 transition-colors"
            >
              <option value="public">Public — everyone can see & write</option>
              <option value="private">Private — invite only</option>
              <option value="read-only">Read-only — announcements only</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="ghost" type="button" onClick={() => setIsChannelModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Invite Member">
        <form onSubmit={handleInviteMember}>
          <Input label="Email Address" type="email" placeholder="colleague@company.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required />
          <Button variant="primary" type="submit" className="w-full">Generate Invite Link</Button>
        </form>
        {generatedInviteLink && (
          <div className="mt-5 p-3 rounded-lg bg-slate-900/60 border border-slate-700/30">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block mb-1.5">Share this link:</span>
            <input readOnly value={generatedInviteLink} onClick={(e: any) => e.target.select()} className="w-full bg-slate-950 border border-slate-700/30 px-3 py-2 rounded-lg text-xs text-brand-cyan font-mono cursor-pointer mb-1.5" />
            <span className="text-[10px] text-slate-500">Link expires in 7 days.</span>
          </div>
        )}
      </Modal>
    </div>
  );
};

const NavItem = ({ to, icon: Icon, label, exact, prefix, current }: { to: string; icon: React.ComponentType<{ size?: number; className?: string }>; label: string; exact?: boolean; prefix?: boolean; current: string }) => {
  const isActive = exact ? current === to : prefix ? current.startsWith(to.replace(/\/$/, '')) : current === to;
  return (
    <Link
      to={to}
      className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm subtle-hover ${
        isActive ? 'bg-white/[0.07] text-white font-medium' : 'text-slate-400 hover:text-slate-200'
      }`}
    >
      <Icon size={15} className={isActive ? 'text-brand-cyan' : 'text-slate-500'} />
      <span>{label}</span>
    </Link>
  );
};

export default WorkspaceLayout;
