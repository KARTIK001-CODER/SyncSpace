import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { AnimatePresence, motion } from 'framer-motion';
import { 
  Send, Paperclip, Edit2, Trash2, Pin, MessageCircle, 
  ChevronRight, Eye, File, Image as ImageIcon
} from 'lucide-react';
import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';
import { MarkdownRenderer } from '../components/MarkdownRenderer';

import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Button } from '../components/ui/Button';

const EMOJI_LIST = ['👍', '❤️', '🔥', '🚀', '👀'];

export const ChatRoom: React.FC = () => {
  const { workspaceId, channelId, userId: dmUserId } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [roomTitle, setRoomTitle] = useState('');
  const [roomDesc, setRoomDesc] = useState('');
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [filesToUpload, setFilesToUpload] = useState<File[]>([]);
  const [previewMarkdown, setPreviewMarkdown] = useState(false);

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editInputVal, setEditInputVal] = useState('');
  const [activeThreadParent, setActiveThreadParent] = useState<any>(null);
  const [threadReplies, setThreadReplies] = useState<any[]>([]);
  const [threadInputVal, setThreadInputVal] = useState('');
  const [threadFiles, setThreadFiles] = useState<File[]>([]);

  const [typingUsers, setTypingUsers] = useState<string[]>([]);

  const messageEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const threadFileInputRef = useRef<HTMLInputElement | null>(null);
  const typingTimeoutRef = useRef<any>(null);

  useEffect(() => { Prism.highlightAll(); }, [messages, previewMarkdown, activeThreadParent, threadReplies]);

  const loadChatData = async () => {
    setMessages([]);
    try {
      if (channelId && workspaceId && workspaceId !== 'undefined') {
        const chanRes = await axios.get(`/api/workspaces/${workspaceId}`);
        const activeChan = chanRes.data.channels.find((c: any) => c._id === channelId);
        if (activeChan) {
          setRoomTitle(`#${activeChan.name}`);
          setRoomDesc(activeChan.description || 'No topic configured');
          setIsReadOnly(activeChan.type === 'read-only' && chanRes.data.myRole === 'member');
        }
        const msgRes = await axios.get(`/api/messages/channel/${channelId}`);
        setMessages(msgRes.data);
      } else if (dmUserId) {
        const dmMsgRes = await axios.get(`/api/direct-messages/user/${dmUserId}`);
        setMessages(dmMsgRes.data);
        if (dmMsgRes.data.length > 0) {
          const peer = dmMsgRes.data[0].sender._id === user?.id ? dmMsgRes.data[0].recipient : dmMsgRes.data[0].sender;
          setRoomTitle(`@${peer.username}`);
          setRoomDesc(peer.bio || 'Direct message');
        } else {
          setRoomTitle('Direct Message');
          setRoomDesc('Start a conversation');
        }
        setIsReadOnly(false);
      }
    } catch {}
  };

  useEffect(() => { loadChatData(); setEditingMessageId(null); setActiveThreadParent(null); }, [channelId, dmUserId]);

  useEffect(() => {
    if (!socket) return;
    if (channelId) {
      socket.emit('joinChannel', channelId);
      return () => { socket.emit('leaveChannel', channelId); };
    }
  }, [socket, channelId]);

  useEffect(() => {
    if (!socket) return;

    const onNewMessage = (msg: any) => { if (channelId && msg.channel === channelId) setMessages((p) => [...p, msg]); };
    const onMessageUpdated = (msg: any) => {
      setMessages((p) => p.map((m) => (m._id === msg._id ? msg : m)));
      if (activeThreadParent?._id === msg._id) setActiveThreadParent(msg);
    };
    const onMessageDeleted = ({ messageId }: { messageId: string }) => {
      setMessages((p) => p.filter((m) => m._id !== messageId));
      if (activeThreadParent?._id === messageId) setActiveThreadParent(null);
    };
    const onNewThreadReply = ({ parentMessageId, reply, threadCount }: any) => {
      setMessages((p) => p.map((m) => m._id === parentMessageId ? { ...m, threadCount } : m));
      if (activeThreadParent?._id === parentMessageId) setThreadReplies((p) => [...p, reply]);
    };
    const onNewDM = (msg: any) => {
      if (dmUserId && (msg.sender._id === dmUserId || msg.recipient._id === dmUserId)) setMessages((p) => [...p, msg]);
    };
    const onTyping = ({ username }: any) => setTypingUsers((p) => p.includes(username) ? p : [...p, username]);
    const onStopTyping = ({ username }: any) => setTypingUsers((p) => p.filter((u) => u !== username));

    socket.on('newMessage', onNewMessage);
    socket.on('messageUpdated', onMessageUpdated);
    socket.on('messageDeleted', onMessageDeleted);
    socket.on('newThreadReply', onNewThreadReply);
    socket.on('newDM', onNewDM);
    socket.on('typing', onTyping);
    socket.on('stopTyping', onStopTyping);

    return () => {
      socket.off('newMessage', onNewMessage);
      socket.off('messageUpdated', onMessageUpdated);
      socket.off('messageDeleted', onMessageDeleted);
      socket.off('newThreadReply', onNewThreadReply);
      socket.off('newDM', onNewDM);
      socket.off('typing', onTyping);
      socket.off('stopTyping', onStopTyping);
    };
  }, [socket, channelId, dmUserId, activeThreadParent]);

  useEffect(() => { messageEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typingUsers]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputVal(e.target.value);
    if (!socket || !channelId) return;
    socket.emit('typing', { channelId, userId: user?.id, username: user?.username });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => { socket.emit('stopTyping', { channelId, userId: user?.id }); }, 2000);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() && filesToUpload.length === 0) return;
    try {
      const formData = new FormData();
      formData.append('content', inputVal);
      filesToUpload.forEach((f) => formData.append('attachments', f));
      if (channelId) {
        await axios.post(`/api/messages/channel/${channelId}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else if (dmUserId) {
        await axios.post(`/api/direct-messages/user/${dmUserId}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      setInputVal('');
      setFilesToUpload([]);
      if (socket && channelId) socket.emit('stopTyping', { channelId, userId: user?.id });
    } catch {}
  };

  const triggerEditMessage = (msg: any) => { setEditingMessageId(msg._id); setEditInputVal(msg.content); };

  const submitEditMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editInputVal.trim()) return;
    try {
      if (channelId) await axios.put(`/api/messages/${editingMessageId}`, { content: editInputVal });
      else if (dmUserId) await axios.put(`/api/direct-messages/${editingMessageId}`, { content: editInputVal });
      setEditingMessageId(null); setEditInputVal('');
    } catch {}
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      if (channelId) await axios.delete(`/api/messages/${messageId}`);
      else if (dmUserId) await axios.delete(`/api/direct-messages/${messageId}`);
    } catch {}
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    try { await axios.post(`/api/messages/${messageId}/react`, { emoji }); } catch {}
  };

  const handleTogglePin = async (messageId: string) => {
    try { await axios.post(`/api/messages/${messageId}/pin`); loadChatData(); } catch {}
  };

  const loadThread = async (msg: any) => {
    setActiveThreadParent(msg);
    try {
      const res = await axios.get(`/api/messages/${msg._id}/threads`);
      setThreadReplies(res.data);
    } catch {}
  };

  const handleSendThreadReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!threadInputVal.trim() && threadFiles.length === 0) return;
    try {
      const formData = new FormData();
      formData.append('content', threadInputVal);
      threadFiles.forEach((f) => formData.append('attachments', f));
      await axios.post(`/api/messages/${activeThreadParent._id}/threads`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setThreadInputVal('');
      setThreadFiles([]);
    } catch {}
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-dark-bg relative">
      
      {/* ─── Messages Pane ─── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="h-14 border-b border-slate-800/40 px-5 flex items-center justify-between shrink-0 bg-dark-surface/50">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-100">{roomTitle}</h2>
            <p className="text-[11px] text-slate-500 truncate">{roomDesc}</p>
          </div>
          <button
            onClick={() => setPreviewMarkdown(!previewMarkdown)}
            className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border transition-colors cursor-pointer ${
              previewMarkdown ? 'bg-brand-cyan/10 border-brand-cyan/20 text-brand-cyan' : 'border-slate-700/30 text-slate-400 hover:text-slate-200 hover:border-slate-600/50'
            }`}
          >
            <Eye size={14} />
            <span>Preview</span>
          </button>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto">
          <div className="py-3">
            {messages.map((msg: any) => {
              const isMe = msg.sender._id === user?.id;
              const hasReactions = msg.reactions?.length > 0;
              const isPinned = msg.isPinned;

              return (
                <div
                  key={msg._id}
                  className={`group flex gap-3 px-5 py-2.5 transition-colors hover:bg-white/[0.015] ${isPinned ? 'border-l-[3px] border-brand-cyan/40 bg-brand-cyan/[0.02]' : ''}`}
                >
                  {/* Avatar */}
                  <div className="h-8 w-8 rounded-lg overflow-hidden shrink-0 bg-slate-900 ring-1 ring-white/[0.06]">
                    <img src={msg.sender.avatar} alt="" className="h-full w-full object-cover" />
                  </div>

                  {/* Body */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold text-slate-100">{msg.sender.username}</span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {isPinned && <Pin size={10} className="text-brand-cyan" />}
                    </div>

                    {editingMessageId === msg._id ? (
                      <form onSubmit={submitEditMessage} className="flex gap-2 items-center mt-1">
                        <input
                          type="text" value={editInputVal} onChange={(e) => setEditInputVal(e.target.value)}
                          className="flex-1 bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-brand-cyan/50"
                        />
                        <Button size="sm" variant="primary" type="submit">Save</Button>
                        <Button size="sm" variant="ghost" type="button" onClick={() => setEditingMessageId(null)}>Cancel</Button>
                      </form>
                    ) : (
                      <div>
                        {previewMarkdown ? (
                          <MarkdownRenderer content={msg.content} />
                        ) : (
                          <p className="text-sm text-slate-300 break-words whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        )}
                        {msg.attachments?.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {msg.attachments.map((url: string, i: number) => {
                              const isImage = /\.(jpg|jpeg|png|webp|gif)$/i.test(url);
                              return (
                                <a key={i} href={url} target="_blank" rel="noreferrer"
                                  className="group/att rounded-lg border border-slate-700/30 overflow-hidden bg-slate-900/40 hover:border-brand-cyan/30 transition-all"
                                >
                                  {isImage ? (
                                    <img src={url} alt="" className="max-h-32 max-w-[200px] object-contain" />
                                  ) : (
                                    <div className="flex items-center gap-2 px-3 py-2 text-xs text-slate-400 group-hover/att:text-slate-200 transition-colors">
                                      <File size={14} />
                                      <span className="truncate max-w-[120px]">Attachment</span>
                                    </div>
                                  )}
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-0.5">
                      {/* Reactions */}
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        {EMOJI_LIST.map((emoji) => (
                          <button key={emoji} onClick={() => handleReaction(msg._id, emoji)}
                            className="text-xs px-1 py-0.5 rounded hover:bg-white/[0.06] transition-colors cursor-pointer"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>

                      {/* Reaction pills */}
                      {hasReactions && (
                        <div className="flex flex-wrap gap-1">
                          {msg.reactions.map((r: any, i: number) => (
                            <button key={i} onClick={() => handleReaction(msg._id, r.emoji)}
                              className="text-[11px] px-1.5 py-0.5 rounded-md bg-white/[0.04] border border-slate-700/30 hover:border-brand-cyan/30 transition-colors"
                            >
                              {r.emoji}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Message actions */}
                      <div className="hidden group-hover:flex items-center gap-1">
                        <button onClick={() => handleTogglePin(msg._id)} className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors cursor-pointer" title="Pin"><Pin size={11} /></button>
                        {isMe && (
                          <>
                            <button onClick={() => triggerEditMessage(msg)} className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors cursor-pointer" title="Edit"><Edit2 size={11} /></button>
                            <button onClick={() => handleDeleteMessage(msg._id)} className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer" title="Delete"><Trash2 size={11} /></button>
                          </>
                        )}
                        {channelId && (
                          <button onClick={() => loadThread(msg)}
                            className="flex items-center gap-1 px-1.5 py-1 rounded text-[10px] text-slate-500 hover:text-brand-purple hover:bg-white/[0.04] transition-colors cursor-pointer"
                          >
                            <MessageCircle size={11} />
                            <span>{msg.threadCount > 0 ? `${msg.threadCount}` : 'Reply'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div ref={messageEndRef} />
        </div>

        {/* Typing */}
        {typingUsers.length > 0 && (
          <div className="px-5 py-1.5 text-[11px] text-brand-cyan/80 font-mono italic">
            {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
          </div>
        )}

        {/* Input */}
        <div className="px-4 pb-4 pt-2 border-t border-slate-800/30 bg-dark-surface/30">
          <form onSubmit={handleSendMessage} className="relative bg-slate-900/60 border border-slate-700/40 rounded-xl flex items-end gap-2 px-3 py-2 focus-within:border-brand-cyan/30 focus-within:ring-1 focus-within:ring-brand-cyan/10 transition-all">
            {filesToUpload.length > 0 && (
              <div className="absolute bottom-full left-0 mb-2 bg-slate-900 border border-slate-700/40 p-2.5 rounded-xl shadow-xl min-w-[200px]">
                <span className="text-[9px] uppercase font-semibold text-slate-500 block mb-1.5">{filesToUpload.length} file(s)</span>
                {filesToUpload.map((f, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 text-xs text-brand-cyan py-0.5">
                    <span className="truncate max-w-[140px] font-mono">{f.name}</span>
                    <button type="button" onClick={() => setFilesToUpload((p) => p.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-300 cursor-pointer">&times;</button>
                  </div>
                ))}
              </div>
            )}
            {!isReadOnly && (
              <button type="button" onClick={() => fileInputRef.current?.click()} className="p-1.5 rounded-lg hover:bg-white/[0.06] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
                <Paperclip size={16} />
              </button>
            )}
            <input type="file" multiple ref={fileInputRef} onChange={(e) => { if (e.target.files) setFilesToUpload(Array.from(e.target.files)); }} className="hidden" />
            <textarea
              rows={1} value={inputVal} disabled={isReadOnly}
              onChange={handleInputChange}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); } }}
              placeholder={isReadOnly ? 'This channel is read-only.' : 'Message... (Enter to send)'}
              className="flex-1 bg-transparent border-0 px-1 py-1 text-sm text-slate-100 placeholder-slate-500/50 focus:outline-none resize-none min-h-[36px] max-h-[120px]"
            />
            <Button type="submit" variant="ghost" disabled={isReadOnly} className="p-1.5 text-slate-400 hover:text-brand-cyan shrink-0 cursor-pointer" size="sm">
              <Send size={16} />
            </Button>
          </form>
        </div>
      </div>

      {/* ─── Thread Panel ─── */}
      <AnimatePresence>
        {activeThreadParent && (
          <motion.div
            initial={{ width: 0, opacity: 0 }} animate={{ width: 360, opacity: 1 }} exit={{ width: 0, opacity: 0 }}
            className="w-[360px] border-l border-slate-800/40 bg-dark-panel/80 flex flex-col shrink-0"
          >
            <div className="h-14 border-b border-slate-800/40 px-4 flex items-center justify-between shrink-0">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Thread</h3>
              <button onClick={() => setActiveThreadParent(null)}
                className="p-1.5 rounded-lg hover:bg-white/[0.06] text-slate-500 hover:text-slate-200 transition-colors cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="p-4 border-b border-slate-800/40 bg-slate-900/20">
              <div className="flex gap-2.5">
                <div className="h-8 w-8 rounded-lg overflow-hidden shrink-0 bg-slate-900 ring-1 ring-white/[0.06]">
                  <img src={activeThreadParent.sender.avatar} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-200">{activeThreadParent.sender.username}</span>
                    <span className="text-[10px] text-slate-500">{new Date(activeThreadParent.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 break-words">{activeThreadParent.content}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {threadReplies.map((rep: any) => (
                <div key={rep._id} className="flex gap-2.5">
                  <div className="h-7 w-7 rounded-lg overflow-hidden shrink-0 bg-slate-900 ring-1 ring-white/[0.06]">
                    <img src={rep.sender.avatar} alt="" className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[11px] font-bold text-slate-200">{rep.sender.username}</span>
                      <span className="text-[9px] text-slate-500">{new Date(rep.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5 break-words">{rep.content}</p>
                    {rep.attachments?.map((url: string, i: number) => {
                      const isImage = /\.(jpg|jpeg|png|webp|gif)$/i.test(url);
                      return isImage ? (
                        <a key={i} href={url} target="_blank" rel="noreferrer" className="inline-block mt-1.5 rounded-lg overflow-hidden border border-slate-700/30">
                          <img src={url} alt="" className="max-h-24 max-w-[140px] object-contain" />
                        </a>
                      ) : (
                        <a key={i} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-1 rounded-lg text-[10px] text-slate-400 bg-slate-900/40 border border-slate-700/30 hover:text-slate-200 transition-colors">
                          <File size={11} /> Attachment
                        </a>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-slate-800/40 bg-slate-900/20">
              {threadFiles.length > 0 && (
                <div className="absolute bottom-20 right-4 bg-slate-900 border border-slate-700/40 p-2 rounded-xl shadow-xl space-y-1 z-[35] min-w-[160px]">
                  <span className="text-[9px] uppercase font-semibold text-slate-500 block mb-1">{threadFiles.length} file(s)</span>
                  {threadFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between gap-3 text-xs text-brand-cyan">
                      <span className="truncate max-w-[100px] font-mono">{f.name}</span>
                      <button type="button" onClick={() => setThreadFiles((p) => p.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-300 cursor-pointer">&times;</button>
                    </div>
                  ))}
                </div>
              )}
              <form onSubmit={handleSendThreadReply} className="flex items-end gap-1.5 bg-slate-900/60 border border-slate-700/40 rounded-lg px-2.5 py-1.5 focus-within:border-brand-cyan/30 transition-all">
                <button type="button" onClick={() => threadFileInputRef.current?.click()} className="p-1 rounded hover:bg-white/[0.06] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
                  <Paperclip size={13} />
                </button>
                <input type="file" multiple ref={threadFileInputRef} onChange={(e) => { if (e.target.files) setThreadFiles(Array.from(e.target.files)); }} className="hidden" />
                <textarea
                  rows={1} value={threadInputVal} onChange={(e) => setThreadInputVal(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendThreadReply(e); } }}
                  placeholder="Reply..." className="flex-1 bg-transparent border-0 px-1 py-1 text-xs text-slate-100 placeholder-slate-500/50 focus:outline-none resize-none min-h-[24px] max-h-[80px]"
                />
                <button type="submit" className="p-1 text-brand-purple hover:bg-white/[0.06] rounded transition-colors cursor-pointer">
                  <Send size={12} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
export default ChatRoom;
