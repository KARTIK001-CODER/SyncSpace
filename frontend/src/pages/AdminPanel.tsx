import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  ShieldAlert, Users, FolderKanban, MessageSquare, 
  FileText, Activity, Trash2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AdminPanel: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [workspacesList, setWorkspacesList] = useState<any[]>([]);
  const [systemLogs, setSystemLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'workspaces' | 'logs'>('users');

  useEffect(() => { if (user?.role !== 'admin') navigate('/'); }, [user]);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes, wsRes] = await Promise.all([
        axios.get('/api/admin/stats'),
        axios.get('/api/admin/users'),
        axios.get('/api/admin/workspaces'),
      ]);
      setStats(statsRes.data.stats);
      setSystemLogs(statsRes.data.logs);
      setUsersList(usersRes.data);
      setWorkspacesList(wsRes.data);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAdminData(); }, []);

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Permanently delete this user?')) return;
    try { await axios.delete(`/api/admin/users/${userId}`); fetchAdminData(); } catch {}
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
          <span className="text-xs text-slate-500">Loading admin panel...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500 border border-rose-500/20">
          <ShieldAlert size={20} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-100">Admin Panel</h1>
          <p className="text-sm text-slate-500 mt-0.5">System-wide management and monitoring.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Users', value: stats?.totalUsers, icon: Users },
          { label: 'Workspaces', value: stats?.totalWorkspaces, icon: FolderKanban },
          { label: 'Channels', value: stats?.totalChannels, icon: Activity },
          { label: 'Messages', value: stats?.totalMessages, icon: MessageSquare },
          { label: 'Files', value: stats?.totalFiles, icon: FileText },
        ].map((m) => (
          <div key={m.label} className="glass-card p-4 flex items-center justify-between">
            <div>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">{m.label}</span>
              <span className="text-xl font-bold text-slate-100">{m.value}</span>
            </div>
            <m.icon size={16} className="text-rose-400" />
          </div>
        ))}
      </div>

      <div className="flex border-b border-slate-800/40">
        {(['users', 'workspaces', 'logs'] as const).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-all cursor-pointer capitalize ${
              activeTab === tab ? 'border-rose-500 text-rose-400 bg-rose-500/5' : 'border-transparent text-slate-500 hover:text-slate-200'
            }`}
          >
            {tab === 'logs' ? 'System Logs' : tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'users' && (
          <div className="overflow-x-auto glass-card p-5">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800/40 text-slate-500 font-bold text-[10px] uppercase tracking-wider">
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/30">
                {usersList.map((usr) => (
                  <tr key={usr._id} className="hover:bg-white/[0.015] transition-colors">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <img src={usr.avatar} alt="" className="h-6 w-6 rounded-full ring-1 ring-slate-800 object-cover" />
                        <span className="font-semibold text-slate-200">{usr.username}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-500 font-mono">{usr.email}</td>
                    <td className="py-3 pr-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                        usr.role === 'admin' ? 'bg-rose-500/10 border-rose-500/25 text-rose-400' : 'bg-slate-800/50 border-slate-700/50 text-slate-400'
                      }`}>{usr.role}</span>
                    </td>
                    <td className="py-3 pr-4 text-[10px] font-mono text-brand-neon">{usr.status}</td>
                    <td className="py-3 text-right">
                      {usr._id !== user?.id ? (
                        <button onClick={() => handleDeleteUser(usr._id)}
                          className="p-1.5 rounded-lg bg-slate-900/50 border border-slate-800/50 text-slate-500 hover:bg-red-950/20 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-600 italic">You</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'workspaces' && (
          <div className="overflow-x-auto glass-card p-5">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800/40 text-slate-500 font-bold text-[10px] uppercase tracking-wider">
                  <th className="py-2.5 pr-4">Workspace</th>
                  <th className="py-2.5 pr-4">Description</th>
                  <th className="py-2.5 pr-4">Owner</th>
                  <th className="py-2.5 text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/30">
                {workspacesList.map((ws) => (
                  <tr key={ws._id} className="hover:bg-white/[0.015] transition-colors">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <img src={ws.icon} alt="" className="h-6 w-6 rounded overflow-hidden ring-1 ring-slate-800 object-cover" />
                        <span className="font-semibold text-slate-200">{ws.name}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-500 max-w-[200px] truncate">{ws.description || <span className="italic text-slate-600">None</span>}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-1.5">
                        <img src={ws.owner?.avatar} alt="" className="h-5 w-5 rounded-full ring-1 ring-slate-800 object-cover" />
                        <span className="text-slate-400">{ws.owner?.username}</span>
                      </div>
                    </td>
                    <td className="py-3 text-right text-slate-500 font-mono">{new Date(ws.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="glass-card p-5 font-mono text-[11px] text-slate-300 max-h-[400px] overflow-y-auto bg-[#090d16]/80">
            {systemLogs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-3 py-1.5 hover:bg-slate-900/20 rounded px-2">
                <span className="text-slate-600 shrink-0">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 bg-brand-cyan/10 border border-brand-cyan/20 text-brand-cyan">
                  {log.level}
                </span>
                <span className="break-all text-slate-400">{log.message}</span>
              </div>
            ))}
            {systemLogs.length === 0 && <p className="text-slate-600 italic text-center py-8">No logs recorded.</p>}
          </div>
        )}
      </div>
    </div>
  );
};
export default AdminPanel;
