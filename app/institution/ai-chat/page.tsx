"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { getConversations, getConversationMessages } from "@/lib/actions/chat";
import { MessageSquare, Plus, ChevronRight, Bot, User } from "lucide-react";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "ai"; content: string };
type Conversation = { id: string; title: string; created_at: string };

const SUGGESTIONS = [
  "Quel est le taux d'exécution du budget ?",
  "Y a-t-il une alerte sur l'absentéisme RH ?",
  "Quel est le taux de réussite académique ?",
  "Combien de projets de recherche actifs avons-nous ?"
];

// Lightweight markdown → HTML renderer
function parseMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h3>$1</h3>")
    .replace(/^> \[\!([A-Z]+)\]\s*\n> (.+)$/gm, (_m, type, content) => {
      const color = type === 'TIP' ? '#1D9E75' : '#C9A84C';
      return `<div style="border-left: 3px solid ${color}; padding: 8px 12px; margin: 8px 0; background: ${color}10; border-radius: 4px;"><strong>${type}</strong><br/>${content}</div>`;
    })
    .replace(/^> (.+)$/gm, "<blockquote>$1</blockquote>")
    .replace(/^(\d+)\. (.+)$/gm, "<li>$2</li>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/^ {3,}- (.+)$/gm, "<li class=\"sub-item\">$1</li>")
    .replace(/((?:<li[\s\S]*?<\/li>\n?)+)/g, "<ul>$1</ul>")
    .replace(/\n{2,}/g, "</p><p>")
    .replace(/\n/g, "<br />");
}

function MarkdownBubble({ content }: { content: string }) {
  return (
    <div
      className="prose-bubble"
      dangerouslySetInnerHTML={{ __html: `<p>${parseMarkdown(content)}</p>` }}
    />
  );
}

function TypingDots() {
  return (
    <span className="typing-dots" aria-label="L'IA réfléchit">
      <span />
      <span />
      <span />
    </span>
  );
}

export default function InstitutionAiChat() {
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversation, setConversation] = useState<Message[]>([]);
  const [history, setHistory] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);
  
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Load conversation history on mount
    getConversations().then((data) => setHistory(data));
  }, []);

  const loadConversationData = async (id: string) => {
    setLoading(true);
    setConversationId(id);
    const msgs = await getConversationMessages(id);
    setConversation(msgs as Message[]);
    setLoading(false);
  };

  const startNewConversation = () => {
    setConversationId(null);
    setConversation([]);
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation, loading]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
  }, [input]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    
    const userMsg: Message = { role: "user", content: text.trim() };
    setConversation((prev) => [...prev, userMsg]);
    setLoading(true);
    setInput("");
    
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          conversationId, 
          message: userMsg.content 
        }),
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setConversation((prev) => [
          ...prev,
          { role: "ai", content: data.response },
        ]);
        
        // If it was a new conversation, update ID and refresh history
        if (!conversationId && data.conversationId) {
          setConversationId(data.conversationId);
          getConversations().then(setHistory);
        }
      } else {
        throw new Error(data.error);
      }
    } catch {
      setConversation((prev) => [
        ...prev,
        { role: "ai", content: "[Erreur de connexion au serveur.]" },
      ]);
    } finally {
      setLoading(false);
    }
  }, [conversationId, loading]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <>
      <style>{`
        .chat-layout {
          display: flex;
          height: calc(100vh - 60px);
          background: #FAF9F6;
          overflow: hidden;
        }
        .chat-sidebar {
          width: 280px;
          border-right: 1px solid var(--color-border-tertiary, #e5e7eb);
          background: #fff;
          display: flex;
          flex-direction: column;
          padding: 16px;
        }
        .chat-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          position: relative;
        }
        .chat-root {
          display: flex;
          flex-direction: column;
          height: 100%;
          max-width: 800px;
          margin: 0 auto;
          width: 100%;
          font-family: var(--font-sans, system-ui, sans-serif);
        }
        .messages {
          flex: 1;
          overflow-y: auto;
          padding: 24px 32px;
          display: flex;
          flex-direction: column;
          gap: 24px;
          scroll-behavior: smooth;
        }
        .messages::-webkit-scrollbar { width: 6px; }
        .messages::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .empty-state {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          color: var(--color-text-tertiary, #64748b);
        }
        .suggestions-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          width: 100%;
          max-width: 600px;
          margin-top: 24px;
        }
        .suggestion-card {
          padding: 12px 16px;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          font-size: 13px;
          color: #334155;
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: left;
        }
        .suggestion-card:hover {
          background: #f8fafc;
          border-color: #cbd5e1;
          transform: translateY(-2px);
          box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);
        }
        .msg-row {
          display: flex;
          gap: 16px;
          width: 100%;
        }
        .msg-row.user { flex-direction: row-reverse; }
        .avatar {
          width: 32px; height: 32px;
          border-radius: 8px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }
        .avatar.ai { background: #1B4F6B; }
        .avatar.user { background: #C9A84C; }
        .bubble {
          max-width: 80%;
          padding: 12px 18px;
          font-size: 14.5px;
          line-height: 1.6;
          word-break: break-word;
          box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
        }
        .bubble.ai {
          background: #fff;
          color: #1e293b;
          border: 1px solid #e2e8f0;
          border-radius: 4px 16px 16px 16px;
          animation: messageFadeIn 0.3s ease-out forwards;
        }
        .bubble.user {
          background: #1B4F6B;
          color: #fff;
          border-radius: 16px 4px 16px 16px;
          animation: messageFadeIn 0.3s ease-out forwards;
        }
        @keyframes messageFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .prose-bubble p { margin: 0 0 10px; }
        .prose-bubble p:last-child { margin: 0; }
        .prose-bubble strong { font-weight: 600; color: #0f172a; }
        .prose-bubble ol { padding-left: 20px; margin: 8px 0; }
        .prose-bubble li { margin: 4px 0; }
        .prose-bubble .sub-item { margin-left: 16px; list-style: disc; }
        .prose-bubble h3 { font-size: 15px; font-weight: 600; margin: 16px 0 8px; color: #0f172a; }
        .prose-bubble blockquote {
          border-left: 3px solid #C9A84C;
          background: #f8fafc;
          padding: 8px 12px;
          margin: 12px 0;
          border-radius: 0 8px 8px 0;
          font-style: italic;
        }
        .typing-dots {
          display: inline-flex;
          gap: 6px;
          align-items: center;
          padding: 8px 4px;
        }
        .typing-dots span {
          display: block;
          width: 8px; height: 8px;
          border-radius: 50%;
          background: #94a3b8;
          animation: blink 1.4s ease-in-out infinite;
        }
        .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
        .typing-dots span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes blink { 0%,80%,100% { opacity: .3; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1.1); } }
        .input-area {
          padding: 24px 32px;
          background: linear-gradient(to top, #FAF9F6 80%, transparent);
        }
        .input-wrapper {
          position: relative;
          display: flex;
          align-items: flex-end;
          background: #fff;
          border: 1px solid #cbd5e1;
          border-radius: 16px;
          box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .input-wrapper:focus-within {
          border-color: #1B4F6B;
          box-shadow: 0 4px 12px -2px rgb(27 79 107 / 0.15);
        }
        .input-box {
          flex: 1;
          resize: none;
          border: none;
          background: transparent;
          padding: 16px 20px;
          font-size: 15px;
          font-family: inherit;
          line-height: 1.5;
          color: #1e293b;
          outline: none;
          max-height: 200px;
        }
        .input-box::placeholder { color: #94a3b8; }
        .send-btn {
          margin: 10px 12px;
          width: 36px; height: 36px;
          border-radius: 10px;
          background: #1B4F6B;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 0.2s;
        }
        .send-btn:hover:not(:disabled) { background: #153e54; transform: scale(1.05); }
        .send-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
      `}</style>

      <div className="chat-layout">
        <div className="chat-sidebar">
          <button 
            onClick={startNewConversation}
            className="flex items-center gap-2 w-full px-4 py-3 bg-[#1B4F6B] text-white rounded-xl hover:bg-[#153e54] transition-colors mb-6 shadow-sm"
          >
            <Plus size={18} />
            <span className="font-medium text-sm">Nouvelle discussion</span>
          </button>
          
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2">
            Historique
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-1">
            {history.length === 0 ? (
              <p className="text-sm text-slate-500 italic px-2">Aucune conversation</p>
            ) : (
              history.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => loadConversationData(conv.id)}
                  className={cn(
                    "flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left transition-colors group",
                    conversationId === conv.id 
                      ? "bg-[#1B4F6B]/10 text-[#1B4F6B] font-medium" 
                      : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  <MessageSquare size={16} className={conversationId === conv.id ? "text-[#1B4F6B]" : "text-slate-400 group-hover:text-slate-500"} />
                  <span className="flex-1 truncate text-sm">{conv.title}</span>
                  {conversationId === conv.id && <ChevronRight size={14} />}
                </button>
              ))
            )}
          </div>
        </div>

        <div className="chat-main">
          <div className="chat-root">
            <div className="messages">
              {conversation.length === 0 && !loading && (
                <div className="empty-state">
                  <div className="w-16 h-16 bg-[#1B4F6B]/10 rounded-2xl flex items-center justify-center mb-2">
                    <Bot size={32} className="text-[#1B4F6B]" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800">Bonjour ! Je suis l'Assistant IA UCAR.</h2>
                  <p className="text-slate-500 mb-4">Posez-moi une question sur vos données académiques, financières, RH ou de recherche.</p>
                  
                  <div className="suggestions-grid">
                    {SUGGESTIONS.map((sug, i) => (
                      <button key={i} className="suggestion-card" onClick={() => sendMessage(sug)}>
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {conversation.map((msg, i) => (
                <div key={i} className={`msg-row ${msg.role}`}>
                  <div className={`avatar ${msg.role}`}>
                    {msg.role === "ai" ? <Bot size={18} /> : <User size={18} />}
                  </div>
                  <div className={`bubble ${msg.role}`}>
                    {msg.role === "ai" ? (
                      <MarkdownBubble content={msg.content} />
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="msg-row ai">
                  <div className="avatar ai"><Bot size={18} /></div>
                  <div className="bubble ai">
                    <TypingDots />
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            <div className="input-area">
              <div className="input-wrapper">
                <textarea
                  ref={textareaRef}
                  className="input-box"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Posez votre question... (Entrée pour envoyer)"
                  disabled={loading}
                  rows={1}
                />
                <button
                  className="send-btn"
                  onClick={() => sendMessage(input)}
                  disabled={loading || !input.trim()}
                  aria-label="Envoyer"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
