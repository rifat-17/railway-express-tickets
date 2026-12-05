
import express, { type Request, type Response } from 'express';
import app from '../../app.ts';

export const availabilityRouter = express.Router();

availabilityRouter.get('/', (req: Request, res: Response) => {
  res.send('Available routerss');
});

availabilityRouter.get('/events', (req: Request, res: Response) => {
  res.send('Available events');
});

// mount the router on an app
// app.use('/calendar', availabilityRouter);