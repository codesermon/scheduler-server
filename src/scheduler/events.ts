import { QueueEvents } from "bullmq";
import logger from "../logger";

const queueEvents = new QueueEvents("Newsletters");

// Event listeners
queueEvents.on("completed", (job) => {
  logger.info(`Job ${job?.jobId} completed successfully!`);
});

queueEvents.on("failed", (job, err) => {
  logger.error(`Job ${job?.jobId} failed: - Reason ${job.failedReason}`, err);
});

queueEvents.on(
  "progress",
  ({ jobId, data }: { jobId: string; data: number | object }) => {
    // jobId received a progress event
    logger.info(`Job ${jobId} progress ...`);
  }
);
