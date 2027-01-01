import { Router } from 'express';
import { getPolicies } from '../services/customerData.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const data = await getPolicies();
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
});

export default router;
