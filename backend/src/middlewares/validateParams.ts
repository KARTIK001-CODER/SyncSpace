import { Request, Response, NextFunction, Router } from 'express';
import mongoose from 'mongoose';

export const validateParamId = (paramName: string) => {
  return (req: Request, res: Response, next: NextFunction, value: any) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return res.status(400).json({ error: `Invalid ${paramName}` });
    }
    next();
  };
};

const ID_PARAMS = [
  'workspaceId',
  'taskId',
  'channelId',
  'roomId',
  'messageId',
  'fileId',
  'userId',
  'dmId',
  'userIdToDelete',
];

export const useIdParamValidation = (router: Router) => {
  ID_PARAMS.forEach(param => {
    router.param(param, validateParamId(param));
  });
};
