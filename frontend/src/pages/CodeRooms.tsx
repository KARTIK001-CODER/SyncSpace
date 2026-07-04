import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Code, MessageSquare, Plus, PlusCircle, ArrowLeft, 
  Trash2, Play, Check, Copy, User, Send
} from 'lucide-react';
import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';

import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { MarkdownRenderer } from '../components/MarkdownRenderer';

export const CodeRooms: React.FC = () => {
  const { workspaceId, roomId } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState<any[]>([]);
  const [activeRoom, setActiveRoom] = useState<any>(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInputVal, setChatInputVal] = useState('');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');
  const [newRoomLang, setNewRoomLang] = useState('javascript');

  const [copied, setCopied] = useState(false);

  const saveTimeoutRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Language color mapping
  const langColors: Record<string, string> = {
    javascript: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
    typescript: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
    python: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    html: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
    css: 'text-pink-400 bg-pink-400/10 border-pink-400/20',
    go: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
    rust: 'text-orange-300 bg-orange-300/10 border-orange-300/20',
    csharp: 'text-violet-400 bg-violet-400/10 border-violet-400/20',
    java: 'text-red-400 bg-red-400/10 border-red-400/20',
    sql: 'text-sky-400 bg-sky-400/10 border-sky-400/20',
    yaml: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
  };

  const fetchRooms = async () => {
    if (!workspaceId || workspaceId === 'undefined') return;
    try {
      const res = await axios.get(`/api/coderooms/workspace/${workspaceId}`);
      setRooms(res.data);
    } catch {}
  };

  useEffect(() => { fetchRooms(); }, [workspaceId]);

  useEffect(() => {
    if (!roomId) { setActiveRoom(null); return; }

    const fetchRoomDetails = async () => {
      try {
        const res = await axios.get(`/api/coderooms/${roomId}`);
        setActiveRoom(res.data.room);
        setCode(res.data.room.code);
        setLanguage(res.data.room.language);
        setChatMessages(res.data.discussions);
      } catch {
        navigate(`/workspace/${workspaceId}/coderooms`);
      }
    };
    fetchRoomDetails();

    if (socket) {
      socket.emit('joinCodeRoom', roomId);
      return () => { socket.emit('leaveCodeRoom', roomId); };
    }
  }, [roomId, socket]);

  useEffect(() => {
    if (!socket || !roomId) return;
    const handleCodeUpdate = ({ code: updatedCode, language: updatedLang }: any) => {
      setCode(updatedCode);
      if (updatedLang) setLanguage(updatedLang);
    };
    const handleNewRoomMessage = (msg: any) => {
      if (msg.codeRoom === roomId) setChatMessages((prev) => [...prev, msg]);
    };
    socket.on('codeUpdate', handleCodeUpdate);
    socket.on('newMessage', handleNewRoomMessage);
    return () => {
      socket.off('codeUpdate', handleCodeUpdate);
      socket.off('newMessage', handleNewRoomMessage);
    };
  }, [socket, roomId]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages]);
  useEffect(() => { Prism.highlightAll(); }, [code, language]);

  const handleEditorChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setCode(value);
    if (socket && roomId) socket.emit('codeChange', { roomId, code: value, language });
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      try { await axios.put(`/api/coderooms/${roomId}`, { code: value, language }); } catch {}
    }, 2000);
  };

  const handleLanguageChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const lang = e.target.value;
    setLanguage(lang);
    if (socket && roomId) socket.emit('codeChange', { roomId, code, language: lang });
    try { await axios.put(`/api/coderooms/${roomId}`, { code, language: lang }); } catch {}
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim() || !workspaceId || workspaceId === 'undefined') return;
    try {
      const res = await axios.post(`/api/coderooms/workspace/${workspaceId}`, {
        name: newRoomName,
        description: newRoomDesc,
        language: newRoomLang,
        code: `// ${newRoomName} - initial draft\n\n`
      });
      setNewRoomName('');
      setNewRoomDesc('');
      setIsCreateModalOpen(false);
      fetchRooms();
      navigate(`/workspace/${workspaceId}/coderoom/${res.data._id}`);
    } catch {}
  };

  const handleDeleteRoom = async (deleteRoomId: string) => {
    if (!window.confirm('Are you sure you want to delete this Code Room?')) return;
    try {
      await axios.delete(`/api/coderooms/${deleteRoomId}`);
      fetchRooms();
      if (roomId === deleteRoomId) navigate(`/workspace/${workspaceId}/coderooms`);
    } catch {}
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInputVal.trim() || !roomId) return;
    try {
      await axios.post(`/api/messages/coderoom/${roomId}`, { content: chatInputVal });
      setChatInputVal('');
    } catch {}
  };

  const languages = ['javascript', 'typescript', 'python', 'html', 'css', 'go', 'rust', 'csharp', 'java', 'sql', 'yaml'];

  if (activeRoom) {
    return (
      <div className="flex-1 flex overflow-hidden bg-dark-bg">
        
        {/* Editor Pane */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-slate-900/60">
          <div className="h-12 px-4 border-b border-slate-900/60 bg-slate-950/30 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <Link to={`/workspace/${workspaceId}/coderooms`}
                className="p-1.5 rounded-lg hover:bg-slate-800/50 text-slate-500 hover:text-slate-200 transition-colors"
              >
                <ArrowLeft size={15} />
              </Link>
              <div className="flex items-center gap-2.5">
                <div className="h-2 w-2 rounded-full bg-brand-neon animate-pulse" />
                <span className="text-sm font-semibold text-slate-200">{activeRoom.name}</span>
                <span className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded ${langColors[language] || langColors.javascript}`}>
                  {language}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select value={language} onChange={handleLanguageChange}
                className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:ring-1 focus:ring-brand-cyan/50 font-mono"
              >
                {languages.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              <button onClick={copyCode}
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 hover:text-brand-cyan hover:border-brand-cyan/40 transition-all cursor-pointer"
              >
                {copied ? <Check size={13} className="text-brand-neon" /> : <Copy size={13} />}
              </button>
            </div>
          </div>

          <div className="flex-1 flex relative font-mono text-[13px] leading-relaxed">
            <textarea value={code} onChange={handleEditorChange} spellCheck={false}
              className="absolute inset-0 w-full h-full p-5 bg-transparent text-slate-200 resize-none focus:outline-none z-10 caret-brand-cyan selection:bg-slate-700/60 overflow-y-auto"
              style={{ WebkitTextFillColor: 'transparent' }}
            />
            <pre className="w-full h-full p-5 bg-dark-bg text-slate-300 overflow-y-auto pointer-events-none m-0">
              <code className={`language-${language}`}>{code || '// Start collaborating here...'}</code>
            </pre>
          </div>
        </div>

        {/* Discussion Panel */}
        <div className="w-[360px] flex flex-col bg-dark-panel shrink-0">
          <div className="h-12 border-b border-slate-900/60 px-4 flex items-center justify-between shrink-0 bg-slate-950/20">
            <div className="flex items-center gap-2">
              <MessageSquare size={14} className="text-slate-500" />
              <span className="font-semibold text-xs text-slate-300">Discussion</span>
              <span className="text-[10px] text-slate-600 font-mono">({chatMessages.length})</span>
            </div>
            <div className="h-1.5 w-1.5 rounded-full bg-brand-neon animate-pulse" />
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {chatMessages.map((msg: any) => (
              <div key={msg._id} className="flex gap-2.5">
                <div className="h-7 w-7 rounded-full overflow-hidden shrink-0 bg-slate-900 border border-slate-800/50 ring-1 ring-slate-800">
                  <img src={msg.sender?.avatar} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[11px] font-bold text-slate-300">{msg.sender?.username}</span>
                    <span className="text-[9px] text-slate-600">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <MarkdownRenderer content={msg.content} />
                </div>
              </div>
            ))}
            {chatMessages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-600 italic gap-2">
                <MessageSquare size={22} className="text-slate-700" />
                <span className="text-xs">No discussion yet. Start a thread on the code above.</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-3 border-t border-slate-900/60 bg-slate-950/20">
            <form onSubmit={handleSendChat} className="flex items-end gap-2 bg-slate-900/60 border border-slate-800/60 rounded-xl p-1.5 focus-within:border-brand-cyan/30 transition-colors">
              <textarea rows={1} value={chatInputVal} onChange={(e) => setChatInputVal(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendChat(e); } }}
                placeholder="Comment on code..."
                className="flex-1 bg-transparent border-0 px-2 py-1 text-xs text-slate-100 placeholder-slate-600 focus:outline-none resize-none min-h-[28px] max-h-[80px]"
              />
              <button type="submit"
                className="p-1.5 rounded-lg text-brand-cyan hover:bg-slate-800/50 transition-colors cursor-pointer disabled:opacity-40"
                disabled={!chatInputVal.trim()}
              >
                <Send size={13} />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Code Rooms</h1>
          <p className="text-sm text-slate-500 mt-0.5">Collaborative, multi-user code editing and review spaces.</p>
        </div>
        <button onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2 rounded-xl gradient-brand text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-brand-purple/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
        >
          <Plus size={14} />
          Create Room
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rooms.map((room) => (
          <div key={room._id}
            className="glass-card p-5 flex flex-col justify-between hover:border-slate-700/60 transition-all relative group"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className={`text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded ${langColors[room.language] || langColors.javascript}`}>
                  {room.language}
                </span>
                {(room.createdBy?._id === user?.id || user?.role === 'admin') && (
                  <button onClick={() => handleDeleteRoom(room._id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-950/20 text-slate-600 hover:text-red-400 transition-all cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
              <h3 className="font-semibold text-sm text-slate-200 mb-1">{room.name}</h3>
              <p className="text-xs text-slate-500 line-clamp-2 mb-5">{room.description || 'No description set.'}</p>
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-slate-800/30">
              <span className="text-[10px] text-slate-600 flex items-center gap-1">
                <User size={11} /> {room.createdBy?.username}
              </span>
              <Link to={`/workspace/${workspaceId}/coderoom/${room._id}`}
                className="px-3 py-1.5 rounded-lg bg-brand-cyan/10 text-brand-cyan text-[11px] font-semibold border border-brand-cyan/20 hover:bg-brand-cyan/20 hover:border-brand-cyan/40 transition-all flex items-center gap-1"
              >
                <Play size={10} className="fill-brand-cyan" /> Open
              </Link>
            </div>
          </div>
        ))}

        {rooms.length === 0 && (
          <div className="col-span-full py-16 flex flex-col items-center justify-center text-center text-slate-500 italic gap-3">
            <div className="h-12 w-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
              <Code size={22} className="text-slate-400" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-400">No Code Rooms</h4>
              <p className="text-xs text-slate-600 mt-1 max-w-sm">Create a room to collaborate on code in real-time with your team.</p>
            </div>
            <button onClick={() => setIsCreateModalOpen(true)}
              className="mt-2 px-4 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:border-slate-700 transition-all cursor-pointer"
            >
              Create Your First Room
            </button>
          </div>
        )}
      </div>

      <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="Create Code Room">
        <form onSubmit={handleCreateRoom} className="space-y-4">
          <Input label="Room Name" type="text" placeholder="e.g. api-refactor-review"
            value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)} required />
          <Input label="Description (optional)" type="text" placeholder="What's this room about?"
            value={newRoomDesc} onChange={(e) => setNewRoomDesc(e.target.value)} />
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Language</label>
            <select value={newRoomLang} onChange={(e: any) => setNewRoomLang(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-brand-cyan/50 font-mono"
            >
              {languages.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" className="gradient-brand text-white">Create Room</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CodeRooms;
