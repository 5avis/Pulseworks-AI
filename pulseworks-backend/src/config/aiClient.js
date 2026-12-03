import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';

const AI_REQUEST_TIMEOUT_MS = 15000;

// Lazily create or validate the Anthropic client reading the key from .env only
export function getAiClient() {
  const apiKey = process.env.AI_API_KEY;

  if (!apiKey || apiKey === 'your_anthropic_api_key') {
    const error = new Error('AI service is not configured.');
    error.statusCode = 503;
    throw error;
  }

  // Disable SDK built-in retries so our service helper handles 5xx retries explicitly
  return new Anthropic({
    apiKey,
    timeout: AI_REQUEST_TIMEOUT_MS,
    maxRetries: 0,
  });
}
