import { Router, Response } from 'express';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth.js';
import { ChatMessageSchema } from '../validators/chat.js';
import { generateGeminiResponse } from '../services/gemini.js';

const router = Router();

// POST /api/chat - Generate AI chatbot response securely via Gemini API
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // 1. Zod Validation
    const validationResult = ChatMessageSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      res.status(400).json({
        error: 'Validation Error',
        details: validationResult.error.flatten().fieldErrors
      });
      return;
    }

    const { message, conversationId, history } = validationResult.data;

    // 2. Call Gemini Service
    const aiResponse = await generateGeminiResponse(message, history);

    // 3. Return response payload
    res.json({
      success: true,
      reply: aiResponse,
      conversationId: conversationId || null,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: error.message || 'Failed to process chat message'
    });
  }
});

export default router;
