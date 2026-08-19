import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MessageSquare, PlusCircle, Sparkles, ArrowRight } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [totalConversations, setTotalConversations] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchConversationCount = async () => {
      if (isSupabaseConfigured && user) {
        try {
          const { count, error } = await supabase
            .from('conversations')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id);

          if (!error && count !== null) {
            setTotalConversations(count);
          }
        } catch (err) {
          console.error('Failed to fetch conversation count:', err);
        }
      } else {
        // Read local storage count in demo mode
        const localChats = localStorage.getItem(`askflow_chats_${user?.id || 'demo'}`);
        if (localChats) {
          try {
            const parsed = JSON.parse(localChats);
            setTotalConversations(parsed.length);
          } catch {
            setTotalConversations(1);
          }
        } else {
          setTotalConversations(0);
        }
      }
      setLoading(false);
    };

    fetchConversationCount();
  }, [user]);

  const handleStartNewChat = () => {
    navigate('/chat', { state: { createNew: true } });
  };

  const displayName = user?.name || user?.email?.split('@')[0] || 'User';

  return (
    <div className="h-full w-full overflow-y-auto p-6 lg:p-10 flex flex-col justify-start">
      <div className="max-w-5xl mx-auto w-full space-y-8">
        
        {/* Welcome Section */}
        <div className="relative rounded-3xl bg-gradient-to-r from-slate-900 via-brand-950/60 to-slate-900 p-8 border border-slate-800 shadow-2xl overflow-hidden">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex items-center gap-3 mb-2">
            <span className="px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Workspace Overview
            </span>
          </div>
          <h1 className="text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
            Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-indigo-300">{displayName}</span>!
          </h1>
          <p className="text-slate-400 text-sm lg:text-base mt-2 max-w-2xl leading-relaxed">
            AskFlow AI is ready to assist you with reasoning, content creation, codebase architecture, and problem solving.
          </p>
        </div>

        {/* Dashboard Grid - Exactly Two Required Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Card 1: Total AI Conversations */}
          <div className="glass-card glass-card-hover rounded-2xl p-7 flex flex-col justify-between border border-slate-800/90 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Total AI Conversations
              </span>
              <div className="w-12 h-12 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400 group-hover:scale-110 transition-transform">
                <MessageSquare className="w-6 h-6" />
              </div>
            </div>
            <div>
              <div className="text-4xl lg:text-5xl font-black text-white tracking-tight">
                {loading ? '...' : totalConversations}
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Active chat threads stored securely in your Supabase account
              </p>
            </div>
          </div>

          {/* Card 2: Start New Chat Button */}
          <div
            onClick={handleStartNewChat}
            className="glass-card glass-card-hover rounded-2xl p-7 flex flex-col justify-between border border-brand-500/30 cursor-pointer group bg-gradient-to-br from-slate-900 via-slate-900 to-brand-950/40 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-300">
                Quick Action
              </span>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/30 group-hover:scale-110 transition-transform">
                <PlusCircle className="w-6 h-6" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-white tracking-tight flex items-center gap-2 group-hover:text-brand-300 transition-colors">
                <span>Start New Chat</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Launch a full-page Gemini AI session to ask questions or generate ideas
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
