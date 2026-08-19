import { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ override: true });

const getSupabaseClient = () => {
  dotenv.config({ override: true });
  const url = process.env.SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (url && key && !url.includes('placeholder') && key !== 'your_supabase_service_role_key_here') {
    return createClient(url, key);
  }
  return null;
};

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name?: string;
  };
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Missing or invalid Authorization header' });
    return;
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      
      if (error || !user) {
        res.status(401).json({ error: 'Unauthorized: Invalid access token' });
        return;
      }

      req.user = {
        id: user.id,
        email: user.email || 'user@example.com',
        name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0]
      };
      return next();
    } catch (err: any) {
      console.error('Supabase token verification error:', err.message);
      res.status(401).json({ error: 'Unauthorized: Failed to verify token' });
      return;
    }
  }

  // Development/Mock Mode Fallback (when SUPABASE_URL is not yet connected to a live instance)
  try {
    // Basic JWT payload extraction for seamless previewing
    const base64Url = token.split('.')[1];
    if (base64Url) {
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = Buffer.from(base64, 'base64').toString('utf-8');
      const decoded = JSON.parse(jsonPayload);
      req.user = {
        id: decoded.sub || 'mock-user-id',
        email: decoded.email || 'user@askflow.ai',
        name: decoded.user_metadata?.full_name || decoded.email?.split('@')[0] || 'Demo User'
      };
      return next();
    }
  } catch {
    // If token format isn't JWT decodeable, attach default fallback for testing
  }

  req.user = {
    id: 'mock-user-123',
    email: 'user@askflow.ai',
    name: 'AskFlow User'
  };

  next();
};
