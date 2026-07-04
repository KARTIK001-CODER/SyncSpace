import { Router } from 'express';
import { z } from 'zod';
import { getConversations, getDMs, sendDM, editDM, deleteDM } from '../controllers/dm.controller';
import { authMiddleware } from '../middlewares/auth';
import { upload } from '../middlewares/upload';
import { useIdParamValidation } from '../middlewares/validateParams';
import { validateBody } from '../middlewares/validate';

const router = Router();
useIdParamValidation(router);

const editDmSchema = z.object({ content: z.string().min(1) });

router.use(authMiddleware);

router.get('/conversations', getConversations);
router.get('/user/:userId', getDMs);
router.post('/user/:userId', upload.array('attachments', 5), sendDM);
router.put('/:dmId', validateBody(editDmSchema), editDM);
router.delete('/:dmId', deleteDM);

export default router;
