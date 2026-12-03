import express from 'express';
import { summarizeTask, summarizeText } from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiUserLimiter } from '../middleware/rateLimitMiddleware.js';
import {
  validateObjectId,
  validateSummarizeText,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

// Authenticate first so the rate limiter can key strictly by req.user.id
router.use(protect, aiUserLimiter);

router.post('/summarize-task/:id', validateObjectId, summarizeTask);
router.post('/summarize-text', validateSummarizeText, summarizeText);

export default router;
