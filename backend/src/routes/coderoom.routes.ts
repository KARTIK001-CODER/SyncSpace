import { Router } from 'express';
import { z } from 'zod';
import { getCodeRooms, createCodeRoom, getCodeRoomDetails, updateCodeRoom, deleteCodeRoom } from '../controllers/coderoom.controller';
import { authMiddleware } from '../middlewares/auth';
import { useIdParamValidation } from '../middlewares/validateParams';
import { validateBody } from '../middlewares/validate';

const router = Router();
useIdParamValidation(router);

const createCodeRoomSchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().optional(),
  language: z.string().optional(),
  code: z.string().optional(),
});

router.use(authMiddleware);

router.get('/workspace/:workspaceId', getCodeRooms);
router.post('/workspace/:workspaceId', validateBody(createCodeRoomSchema), createCodeRoom);
router.get('/:roomId', getCodeRoomDetails);
router.put('/:roomId', updateCodeRoom);
router.delete('/:roomId', deleteCodeRoom);

export default router;
