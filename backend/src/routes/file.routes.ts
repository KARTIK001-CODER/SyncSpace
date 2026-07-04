import { Router } from 'express';
import { uploadFile, getWorkspaceFiles, deleteFile } from '../controllers/file.controller';
import { authMiddleware } from '../middlewares/auth';
import { upload } from '../middlewares/upload';
import { useIdParamValidation } from '../middlewares/validateParams';

const router = Router();
useIdParamValidation(router);

router.use(authMiddleware);

router.post('/upload', upload.single('file'), uploadFile);
router.get('/workspace/:workspaceId', getWorkspaceFiles);
router.delete('/:fileId', deleteFile);

export default router;
