import { supabase } from './supabase';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export interface ChatRequestOptions {
  message: string;
  conversationId?: string | null;
  history?: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
}

export interface ChatResponse {
  success: boolean;
  reply: string;
  conversationId?: string | null;
  timestamp?: string;
  error?: string;
}

export const sendChatMessage = async (options: ChatRequestOptions): Promise<ChatResponse> => {
  // Get current auth session token
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token || 'mock-demo-token';

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      message: options.message,
      conversationId: options.conversationId,
      history: options.history || []
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || errorData.error || `HTTP error ${response.status}`);
  }

  return response.json();
};
