import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCodeToClipboard = (code: string, blockId: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(blockId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!content) return null;

  return (
    <div className="text-slate-300 leading-relaxed text-xs break-words whitespace-pre-wrap markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ node, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match && !content.includes(`\`\`\`\n${children}`);
            
            if (isInline) {
              return (
                <code className="bg-white/10 text-white px-1.5 py-0.5 rounded text-[12px] font-mono" {...props}>
                  {children}
                </code>
              );
            }

            const language = match ? match[1] : 'javascript';
            const codeStr = String(children).replace(/\n$/, '');
            const blockId = node?.position?.start.line?.toString() || Math.random().toString();
            const isCopied = copiedId === blockId;

            return (
              <div className="rounded-md overflow-hidden border border-white/[0.08] bg-[#0a0a0a] my-3">
                <div className="flex items-center justify-between px-4 py-2 bg-[#111] border-b border-white/[0.08] text-[11px] font-mono text-slate-400">
                  <span className="uppercase text-white font-medium tracking-wide">{language} snippet</span>
                  <button
                    onClick={() => copyCodeToClipboard(codeStr, blockId)}
                    className="flex items-center gap-1 hover:text-[#06b6d4] transition-colors cursor-pointer"
                  >
                    {isCopied ? <Check size={12} className="text-[#06b6d4]" /> : <Copy size={12} />}
                    <span>{isCopied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-4 overflow-x-auto text-xs leading-relaxed font-mono">
                  <code className={className} {...props}>
                    {children}
                  </code>
                </pre>
              </div>
            );
          },
          a({ node, children, ...props }) {
            return <a className="text-brand-cyan hover:underline" target="_blank" rel="noreferrer" {...props}>{children}</a>;
          },
          p({ node, children, ...props }) {
            return <p className="mb-2 last:mb-0" {...props}>{children}</p>;
          },
          ul({ node, children, ...props }) {
            return <ul className="list-disc pl-4 mb-2 space-y-1" {...props}>{children}</ul>;
          },
          ol({ node, children, ...props }) {
            return <ol className="list-decimal pl-4 mb-2 space-y-1" {...props}>{children}</ol>;
          },
          blockquote({ node, children, ...props }) {
            return <blockquote className="border-l-2 border-white/20 pl-4 py-1 italic text-slate-400 my-3" {...props}>{children}</blockquote>;
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
