import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

export interface ChatHistoryItem {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export const generateGeminiResponse = async (
  prompt: string,
  history: ChatHistoryItem[] = []
): Promise<string> => {
  dotenv.config({ override: true });
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.trim() === '' || apiKey === 'your_gemini_api_key_here') {
    return `[AskFlow AI Server Notice] The GEMINI_API_KEY is not configured in the server environment variables. Please add your key to server/.env to enable live Gemini AI completions.`;
  }

  const ai = new GoogleGenAI({ apiKey });

  // Format chat history into Gemini contents structure
  const contents = [
    ...history
      .filter(item => item.role === 'user' || item.role === 'assistant')
      .map(item => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.content }]
      })),
    {
      role: 'user',
      parts: [{ text: prompt }]
    }
  ];

  // List of active models to try in order of preference
  const modelsToTry = ['gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-2.0-flash'];

  let lastError: any = null;

  for (const modelName of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: contents,
        config: {
          systemInstruction: "You are AskFlow AI, a helpful, intelligent, and accurate AI assistant. You give insightful, structured, and friendly answers using Markdown formatting."
        }
      });

      if (response && response.text) {
        return response.text;
      }
    } catch (err: any) {
      console.warn(`Model ${modelName} failed:`, err.message || err);
      lastError = err;
    }
  }

  const errMsg = lastError?.message || 'Failed to generate response from Gemini AI.';
  throw new Error(`Gemini API Error: ${errMsg}`);
};
