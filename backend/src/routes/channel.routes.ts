import { Router } from 'express';
import { z } from 'zod';
import { createChannel, getChannels, updateChannel, deleteChannel } from '../controllers/channel.controller';
import { authMiddleware } from '../middlewares/auth';
import { useIdParamValidation } from '../middlewares/validateParams';
import { validateBody } from '../middlewares/validate';

const router = Router();
useIdParamValidation(router);

const createChannelSchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().optional(),
  type: z.enum(['public', 'private', 'read-only']).optional(),
});

router.use(authMiddleware);

router.post('/workspace/:workspaceId', validateBody(createChannelSchema), createChannel);
router.get('/workspace/:workspaceId', getChannels);
router.put('/:channelId', updateChannel);
router.delete('/:channelId', deleteChannel);

export default router;
