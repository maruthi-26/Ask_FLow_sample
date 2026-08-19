import { z } from 'zod';

export const ChatMessageSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(4000, 'Message is too long'),
  conversationId: z.string().uuid('Invalid conversation ID').optional(),
  history: z.array(
    z.object({
      role: z.enum(['user', 'assistant', 'system']),
      content: z.string()
    })
  ).optional().default([])
});

export type ChatMessageInput = z.infer<typeof ChatMessageSchema>;
