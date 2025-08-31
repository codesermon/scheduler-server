import { Queue } from 'bullmq';
import { createBullBoard } from '@bull-board/api'
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter'
import { ExpressAdapter } from '@bull-board/express'
import { redisClientQueue } from '../redis';


export const newsletterQueue = new Queue('Newsletters', { connection: redisClientQueue });

// setup bull-board

const queueAdapter = new BullMQAdapter(newsletterQueue);


export const serverAdapter = new ExpressAdapter();

serverAdapter.setBasePath(String(process.env.QUEUE_PATH));

createBullBoard({ 
  queues: [queueAdapter], 
  serverAdapter,
  options: {
    uiConfig: {
      boardTitle: 'Bull Job Board',
      miscLinks: [{text: 'Logout', url: '/logout'}],
    },
  },
})



