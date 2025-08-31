import Bree from 'bree';
import logger from '../logger';
import Graceful from '@ladjs/graceful'
import path from 'path';

Bree.extend(require('@breejs/ts-worker'));

export const bree = new Bree({
    logger,

    root: path.join(__dirname, '../bree/jobs/'),

    acceptedExtensions: ['.ts', '.js'],

    defaultExtension: process.env.TS_NODE ? 'ts' : 'js',

    jobs: [
        {
            name: "schedule-newsletter-jobs",
            interval: '2m',

        }
    ],
    errorHandler: (error, workerMetadata) => {
        // workerMetadata will be populated with extended worker information only if
        // Bree instance is initialized with parameter `workerMetadata: true`
        if (workerMetadata.threadId) {
          logger.info(`There was an error while running a worker ${workerMetadata.name} with thread ID: ${workerMetadata.threadId}`)
        } else {
          logger.info(`There was an error while running a worker ${workerMetadata.name}`)
        }
    
        logger.error(error?.message);
        // errorService.captureException(error);
      }
});

// handle graceful reloads, pm2 support, and events like SIGHUP, SIGINT, etc.
const graceful = new Graceful({ 
    brees: [bree],
    logger
});
graceful.listen();

// start all jobs (this is the equivalent of reloading a crontab):
(async () => {
  await bree.start();
  logger.info(`Bree started...`)
})();

