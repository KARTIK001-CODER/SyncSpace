import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  MessageSquare, Users, FileText, CheckCircle2, 
  ArrowUpRight, Download, Plus
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const Dashboard: React.FC = () => {
  const { workspaceId } = useParams();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardStats = async () => {
    if (!workspaceId || workspaceId === 'undefined') return;
    try {
      setLoading(true);
      const res = await axios.get(`/api/workspaces/${workspaceId}/dashboard`);
      setStats(res.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchDashboardStats(); }, [workspaceId]);

  const triggerCelebrate = () => {
    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-brand-cyan border-t-transparent" />
          <span className="text-xs text-slate-500">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  const metrics = stats?.metrics || { totalMessagesToday: 0, activeMembers: 0, onlineMembers: 0, filesShared: 0 };
  const recentFiles = stats?.recentFiles || [];
  const tasks = stats?.tasksOverview || { todo: 0, inProgress: 0, review: 0, done: 0, total: 0 };
  const taskDonePct = tasks.total > 0 ? Math.round((tasks.done / tasks.total) * 100) : 0;

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-7">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            Workspace Dashboard
            <span className="px-2 py-0.5 rounded text-[9px] font-semibold bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/20 uppercase tracking-wider">Live</span>
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Overview of workspace activity and metrics.</p>
        </div>
        {tasks.done > 0 && taskDonePct === 100 && (
          <button onClick={triggerCelebrate}
            className="px-4 py-2 rounded-lg gradient-brand text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-brand-purple/20 hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer"
          >
            Celebrate Milestone!
          </button>
        )}
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Messages Today', value: metrics.totalMessagesToday, sub: 'Sent in channels', icon: MessageSquare, color: 'text-brand-cyan', bg: 'bg-brand-cyan/10' },
          { label: 'Online Members', value: `${metrics.onlineMembers}/${metrics.activeMembers}`, sub: 'Currently active', icon: Users, color: 'text-brand-neon', bg: 'bg-brand-neon/10' },
          { label: 'Files Shared', value: metrics.filesShared, sub: 'Total uploads', icon: FileText, color: 'text-brand-purple', bg: 'bg-brand-purple/10' },
          { label: 'Sprint Progress', value: `${taskDonePct}%`, sub: `${tasks.done}/${tasks.total} done`, icon: CheckCircle2, color: 'text-brand-amber', bg: 'bg-brand-amber/10' },
        ].map((card) => (
          <div key={card.label} className="glass-card p-5 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{card.label}</span>
              <div className="text-2xl font-bold text-slate-100 mt-1">{card.value}</div>
              <span className="text-[11px] text-slate-500">{card.sub}</span>
            </div>
            <div className={`h-10 w-10 rounded-xl ${card.bg} flex items-center justify-center ${card.color}`}>
              <card.icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Sprint Roadmap */}
        <div className="lg:col-span-1 glass-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm text-slate-200">Sprint Roadmap</h3>
              <Link to={`/workspace/${workspaceId}/tasks`} className="text-[11px] text-brand-cyan hover:text-brand-cyan/80 flex items-center gap-0.5 transition-colors">
                Configure <ArrowUpRight size={11} />
              </Link>
            </div>
            <p className="text-xs text-slate-500 mb-5">Task distribution across stages.</p>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                  <span>Progress</span>
                  <span className="font-semibold text-slate-200">{taskDonePct}%</span>
                </div>
                <div className="h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800/50">
                  <div className="h-full gradient-brand rounded-full transition-all duration-500" style={{ width: `${taskDonePct}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Backlog', value: tasks.todo, color: 'text-slate-400' },
                  { label: 'In Progress', value: tasks.inProgress, color: 'text-brand-cyan' },
                  { label: 'Review', value: tasks.review, color: 'text-brand-purple' },
                  { label: 'Released', value: tasks.done, color: 'text-brand-neon' },
                ].map((s) => (
                  <div key={s.label} className="bg-slate-900/30 p-2.5 rounded-lg border border-slate-800/40">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase">{s.label}</span>
                    <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <Link to={`/workspace/${workspaceId}/tasks`} className="mt-5">
            <button className="w-full bg-slate-900/50 hover:bg-slate-800/50 text-xs py-2 rounded-lg font-medium border border-slate-700/30 text-slate-400 hover:text-slate-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
              <Plus size={12} /> New Task
            </button>
          </Link>
        </div>

        {/* Files */}
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm text-slate-200">Recent Files</h3>
            <span className="text-[10px] font-medium bg-slate-900/50 px-2 py-0.5 rounded text-slate-500 border border-slate-800/40">{recentFiles.length} items</span>
          </div>
          <p className="text-xs text-slate-500 mb-4">Files uploaded in this workspace.</p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800/40 text-slate-500 font-semibold text-[10px] uppercase tracking-wider">
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Size</th>
                  <th className="py-2.5 pr-4">Uploaded by</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/30">
                {recentFiles.map((file: any) => (
                  <tr key={file._id} className="hover:bg-white/[0.015] transition-colors">
                    <td className="py-3 pr-4 font-medium text-slate-200 truncate max-w-[200px]" title={file.filename}>{file.filename}</td>
                    <td className="py-3 pr-4 text-slate-500">
                      {Math.round(file.size / 1024) > 1024
                        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
                        : `${Math.round(file.size / 1024)} KB`}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-1.5">
                        <div className="h-5 w-5 rounded overflow-hidden bg-slate-800">
                          <img src={file.uploadedBy?.avatar} alt="" className="h-full w-full object-cover" />
                        </div>
                        <span className="text-slate-400">{file.uploadedBy?.username}</span>
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <a href={file.url} target="_blank" rel="noreferrer"
                        className="inline-flex items-center justify-center p-1.5 rounded-lg bg-slate-900/50 hover:bg-brand-cyan/10 border border-slate-700/30 hover:border-brand-cyan/30 text-slate-500 hover:text-brand-cyan transition-all"
                      >
                        <Download size={12} />
                      </a>
                    </td>
                  </tr>
                ))}
                {recentFiles.length === 0 && (
                  <tr><td colSpan={4} className="py-8 text-center text-slate-500 italic">No files uploaded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
