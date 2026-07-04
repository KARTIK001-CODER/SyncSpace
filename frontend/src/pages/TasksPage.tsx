import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { 
  CheckSquare, Plus, Calendar as CalendarIcon, 
  Trash2, ArrowRight, ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';

const COLUMNS = [
  { id: 'todo' as const, name: 'Backlog', accent: 'border-t-brand-purple' },
  { id: 'in_progress' as const, name: 'In Progress', accent: 'border-t-brand-cyan' },
  { id: 'review' as const, name: 'Review', accent: 'border-t-amber-500' },
  { id: 'done' as const, name: 'Done', accent: 'border-t-brand-neon' },
];

export const TasksPage: React.FC = () => {
  const { workspaceId } = useParams();
  const { user } = useAuth();

  const [tasks, setTasks] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<'todo' | 'in_progress' | 'review' | 'done'>('todo');

  const fetchData = async () => {
    if (!workspaceId || workspaceId === 'undefined') return;
    try {
      setLoading(true);
      const [taskRes, wsRes] = await Promise.all([
        axios.get(`/api/tasks/workspace/${workspaceId}`),
        axios.get(`/api/workspaces/${workspaceId}`),
      ]);
      setTasks(taskRes.data);
      setMembers(wsRes.data.members?.map((m: any) => m.user) || []);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [workspaceId]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !workspaceId) return;
    try {
      await axios.post(`/api/tasks/workspace/${workspaceId}`, {
        title, description, assigneeId: assigneeId || undefined, dueDate: dueDate || undefined, status,
      });
      setTitle(''); setDescription(''); setAssigneeId(''); setDueDate(''); setStatus('todo');
      setIsModalOpen(false);
      fetchData();
    } catch {}
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try { await axios.put(`/api/tasks/${taskId}`, { status: newStatus }); fetchData(); } catch {}
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Delete this task?')) return;
    try { await axios.delete(`/api/tasks/${taskId}`); fetchData(); } catch {}
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-brand-cyan border-t-transparent" />
          <span className="text-xs text-slate-500">Loading tasks...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <CheckSquare size={20} className="text-brand-purple" /> Tasks
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Track sprint deliverables and team progress.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 rounded-xl gradient-brand text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-brand-purple/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
        >
          <Plus size={14} /> New Task
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4 min-h-0 overflow-y-auto pb-6">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          return (
            <div key={col.id} className="flex flex-col bg-slate-900/20 border border-slate-800/40 rounded-xl min-h-[300px]">
              <div className={`border-t-2 ${col.accent} px-4 py-3 flex items-center justify-between shrink-0 bg-slate-900/30 rounded-t-xl`}>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{col.name}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">{colTasks.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {colTasks.map((task) => (
                  <div key={task._id} className="glass-card p-3.5 space-y-3 hover:border-slate-700/60 transition-all">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-200">{task.title}</h4>
                      {task.description && <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{task.description}</p>}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-800/30">
                      {task.dueDate ? (
                        <span className="flex items-center gap-1"><CalendarIcon size={10} /> {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                      ) : <span className="text-slate-600">No deadline</span>}
                      {task.assignee ? (
                        <div className="flex items-center gap-1" title={task.assignee.username}>
                          <img src={task.assignee.avatar} alt="" className="h-4 w-4 rounded-full ring-1 ring-slate-800" />
                          <span className="text-slate-400 truncate max-w-[50px]">{task.assignee.username}</span>
                        </div>
                      ) : <span className="text-slate-600">Unassigned</span>}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button onClick={() => handleDeleteTask(task._id)}
                        className="p-1 rounded hover:bg-red-950/20 text-slate-600 hover:text-red-400 transition-colors cursor-pointer">
                        <Trash2 size={11} />
                      </button>
                      <div className="flex gap-1">
                        {col.id !== 'todo' && (
                          <button onClick={() => { const i = COLUMNS.findIndex(c => c.id === col.id); handleStatusChange(task._id, COLUMNS[i-1].id); }}
                            className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-500 hover:text-brand-cyan hover:border-brand-cyan/50 transition-all cursor-pointer">
                            <ArrowLeft size={10} />
                          </button>
                        )}
                        {col.id !== 'done' && (
                          <button onClick={() => { const i = COLUMNS.findIndex(c => c.id === col.id); handleStatusChange(task._id, COLUMNS[i+1].id); }}
                            className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-500 hover:text-brand-cyan hover:border-brand-cyan/50 transition-all cursor-pointer">
                            <ArrowRight size={10} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {colTasks.length === 0 && (
                  <div className="py-8 text-center text-[10px] text-slate-600 italic">No tasks</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <Input label="Title" type="text" placeholder="e.g. Implement auth middleware"
            value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Input label="Description" type="text" placeholder="Task details..."
            value={description} onChange={(e) => setDescription(e.target.value)} />
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Assignee</label>
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-brand-cyan/50"
            >
              <option value="">-- Select --</option>
              {members.map((m: any) => <option key={m._id} value={m._id}>{m.username}</option>)}
            </select>
          </div>
          <Input label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Initial Status</label>
            <select value={status} onChange={(e: any) => setStatus(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-brand-cyan/50"
            >
              <option value="todo">Backlog</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" className="gradient-brand text-white">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TasksPage;
