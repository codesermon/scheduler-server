import IORedis from 'ioredis';

// export const redisClient = new IORedis({ maxRetriesPerRequest: null });

export const redisClientQueue = new IORedis({ maxRetriesPerRequest: 1 });

export const redisClientWorker = new IORedis({ maxRetriesPerRequest: null });


