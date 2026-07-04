import { Router } from 'express';
import { z } from 'zod';
import { 
  getMessages, 
  createMessage, 
  editMessage, 
  deleteMessage, 
  reactToMessage, 
  pinMessage,
  getThreadReplies,
  createThreadReply,
  createCodeRoomMessage
} from '../controllers/message.controller';
import { authMiddleware } from '../middlewares/auth';
import { upload } from '../middlewares/upload';
import { useIdParamValidation } from '../middlewares/validateParams';
import { validateBody } from '../middlewares/validate';

const router = Router();
useIdParamValidation(router);

const editMessageSchema = z.object({
  content: z.string().min(1),
});
const reactSchema = z.object({
  emoji: z.string().min(1).max(10),
});
const codeRoomMessageSchema = z.object({
  content: z.string().min(1),
});

router.use(authMiddleware);

router.get('/channel/:channelId', getMessages);
router.post('/channel/:channelId', upload.array('attachments', 5), createMessage);
router.post('/coderoom/:roomId', validateBody(codeRoomMessageSchema), createCodeRoomMessage);
router.put('/:messageId', validateBody(editMessageSchema), editMessage);
router.delete('/:messageId', deleteMessage);
router.post('/:messageId/react', validateBody(reactSchema), reactToMessage);
router.post('/:messageId/pin', pinMessage);
router.get('/:messageId/threads', getThreadReplies);
router.post('/:messageId/threads', upload.array('attachments', 5), createThreadReply);

export default router;
