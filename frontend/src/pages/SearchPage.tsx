import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Search, MessageSquare, File, Hash, Code, User, 
  Loader2, ChevronRight 
} from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer';

export const SearchPage: React.FC = () => {
  const { workspaceId } = useParams();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [results, setResults] = useState<any>({ messages: [], files: [], channels: [], users: [], coderooms: [] });
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedQuery(query), 400);
    return () => clearTimeout(handler);
  }, [query]);

  useEffect(() => {
    if (!debouncedQuery.trim() || !workspaceId) {
      setResults({ messages: [], files: [], channels: [], users: [], coderooms: [] });
      setHasSearched(false);
      return;
    }
    const performSearch = async () => {
      setLoading(true);
      setHasSearched(true);
      try {
        const res = await axios.get(`/api/search?workspaceId=${workspaceId}&query=${encodeURIComponent(debouncedQuery)}&type=${filterType}`);
        setResults(res.data);
      } catch {}
      finally { setLoading(false); }
    };
    performSearch();
  }, [debouncedQuery, filterType, workspaceId]);

  const totalResults = results.messages.length + results.files.length + results.channels.length + results.users.length + results.coderooms.length;

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Search</h1>
          <p className="text-sm text-slate-500 mt-0.5">Find messages, files, channels, and people.</p>
        </div>

        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search anything..."
            className="w-full bg-slate-900/60 border border-slate-700/60 focus:border-brand-cyan/50 rounded-xl pl-11 pr-11 py-3.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-cyan/30 transition-all"
          />
          {loading && <Loader2 size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-cyan animate-spin" />}
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All', icon: Search },
            { id: 'messages', label: 'Messages', icon: MessageSquare },
            { id: 'files', label: 'Files', icon: File },
            { id: 'channels', label: 'Channels', icon: Hash },
            { id: 'coderooms', label: 'Code', icon: Code },
            { id: 'users', label: 'People', icon: User },
          ].map(f => (
            <button key={f.id} onClick={() => setFilterType(f.id)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                filterType === f.id
                  ? 'bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30'
                  : 'bg-slate-900/50 border border-slate-800/50 text-slate-500 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <f.icon size={13} /> {f.label}
            </button>
          ))}
        </div>

        {hasSearched && loading && (
          <div className="text-center py-12 text-sm text-slate-500">Searching...</div>
        )}

        {hasSearched && !loading && totalResults === 0 && (
          <div className="text-center py-12">
            <Search size={32} className="mx-auto text-slate-700 mb-3" />
            <h3 className="text-sm font-semibold text-slate-400">No results</h3>
            <p className="text-xs text-slate-600 mt-1">Try different keywords or filters.</p>
          </div>
        )}

        {!hasSearched && (
          <div className="text-center py-12 text-sm text-slate-600 italic">Type to search across your workspace...</div>
        )}

        <div className="space-y-6">
          {results.messages?.length > 0 && (
            <Section title="Messages" icon={MessageSquare} count={results.messages.length}>
              {results.messages.map((msg: any) => (
                <Link key={msg._id} to={`/workspace/${workspaceId}/channel/${msg.channel?._id}`}
                  className="block glass-card p-4 hover:border-slate-700/60 transition-all group"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <img src={msg.sender?.avatar} className="h-5 w-5 rounded-full ring-1 ring-slate-800" alt="" />
                    <span className="text-xs font-semibold text-slate-300">{msg.sender?.username}</span>
                    <span className="text-[10px] text-slate-600">in #{msg.channel?.name}</span>
                    <ChevronRight size={13} className="ml-auto text-slate-700 group-hover:text-brand-cyan transition-colors" />
                  </div>
                  <div className="text-xs text-slate-400 line-clamp-2">
                    <MarkdownRenderer content={msg.content} />
                  </div>
                </Link>
              ))}
            </Section>
          )}

          {results.files?.length > 0 && (
            <Section title="Files" icon={File} count={results.files.length}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {results.files.map((file: any) => (
                  <a key={file._id} href={file.url} target="_blank" rel="noreferrer"
                    className="glass-card p-3 flex items-center gap-3 hover:border-slate-700/60 transition-all group"
                  >
                    <div className="h-9 w-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                      <File size={16} className="text-brand-purple group-hover:text-brand-cyan transition-colors" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-300 truncate">{file.filename}</p>
                      <p className="text-[10px] text-slate-500">@{file.uploadedBy?.username}</p>
                    </div>
                  </a>
                ))}
              </div>
            </Section>
          )}

          {results.coderooms?.length > 0 && (
            <Section title="Code Rooms" icon={Code} count={results.coderooms.length}>
              {results.coderooms.map((room: any) => (
                <Link key={room._id} to={`/workspace/${workspaceId}/coderoom/${room._id}`}
                  className="block glass-card p-4 hover:border-slate-700/60 transition-all group"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-sm font-semibold text-slate-200">{room.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-brand-purple font-mono border border-slate-800">{room.language}</span>
                    <ChevronRight size={13} className="ml-auto text-slate-700 group-hover:text-brand-cyan transition-colors" />
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-1">{room.description}</p>
                </Link>
              ))}
            </Section>
          )}

          {results.users?.length > 0 && (
            <Section title="People" icon={User} count={results.users.length}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {results.users.map((u: any) => (
                  <Link key={u._id} to={`/workspace/${workspaceId}/dm/${u._id}`}
                    className="glass-card p-3 flex items-center gap-3 hover:border-slate-700/60 transition-all group"
                  >
                    <img src={u.avatar} className="h-9 w-9 rounded-full ring-1 ring-slate-800" alt="" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-300 truncate">{u.username}</p>
                      <p className="text-[10px] text-slate-500 truncate">{u.email}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </Section>
          )}

          {results.channels?.length > 0 && (
            <Section title="Channels" icon={Hash} count={results.channels.length}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {results.channels.map((chan: any) => (
                  <Link key={chan._id} to={`/workspace/${workspaceId}/channel/${chan._id}`}
                    className="glass-card p-3 flex items-center gap-3 hover:border-slate-700/60 transition-all group"
                  >
                    <div className="h-9 w-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                      <Hash size={16} className="text-slate-500 group-hover:text-brand-cyan transition-colors" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-300 truncate">#{chan.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{chan.description || 'No description'}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
};

const Section: React.FC<{ title: string; icon: any; count: number; children: React.ReactNode }> = ({ title, icon: Icon, count, children }) => (
  <div>
    <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 pb-2 border-b border-slate-800/40">
      <Icon size={14} /> {title} <span className="text-slate-600 font-mono">({count})</span>
    </h3>
    {children}
  </div>
);

export default SearchPage;
