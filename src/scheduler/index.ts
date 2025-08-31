import { prisma } from "../db";
import logger from "../logger";
import { CreateScheduleOption, RepeatStrategy, RetryStrategy } from "../types";
import { newsletterQueue } from "./queue";
import "./worker"
import "./events"
export async function createNewsletterJob(
  args: { id: string; groups: string; retry?: boolean; },
  opts: CreateScheduleOption
) {
  try {
    const jobName = `newsletter-${args.id.slice(-10)}`;
    logger.info(`Scheduling ${jobName} job...`);
    // calculate date delay
    const scheduleDelay = new Date(opts.scheduleAt).getTime() - Date.now();
    const backoffDelay =
      scheduleDelay > 5 * 60 * 1000 ? 5 * 60 * 1000 : scheduleDelay;
    if (opts.repeatable) {
      const pattern = `${opts?.pattern?.sec ?? "*"} ${
        opts?.pattern?.min ?? "*"
      } ${opts?.pattern?.hr ?? "*"} ${opts?.pattern?.dom ?? "*"} ${
        opts?.pattern?.mon ?? "*"
      } ${opts?.pattern?.dow ?? "*"}`;

      console.log(`Pattern: ${pattern}`)

      await newsletterQueue.add(jobName, args, {
        jobId: args.id,
        attempts: opts.retryAttempts,
        backoff: {
          type: opts.retryStrategy as RetryStrategy,
          delay: backoffDelay,
        },
        removeOnComplete: {
          age: 1 * 3600, // 1 hour
        },
        removeOnFail: {
          age: 24 * 3600, // keep up to 24 hours
        },
        repeat: {
          immediately: opts.immediately,
          startDate: opts?.startDate ? new Date(String(opts.startDate)) : undefined,
          endDate: opts?.endDate ? new Date(String(opts.endDate)) : undefined,
          limit: opts.limit,
          ...(opts.repeatStrategy === RepeatStrategy.EVERY
            ? {
                every: opts?.interval ?? scheduleDelay,
              }
            : {
                pattern,
              }),
        },
      });
    } else {
      // add delay and schedule job
      await newsletterQueue.add(jobName, args, {
        jobId: args.id,
        delay: scheduleDelay,
        attempts: opts.retryAttempts,
        backoff: {
          type: opts.retryStrategy as RetryStrategy,
          delay: backoffDelay,
        },
        removeOnComplete: {
          age: 1 * 3600, // 1 hour
        },
        removeOnFail: {
          age: 24 * 3600, // keep up to 24 hours
        },
      });
    }
    // update prisma to show that the job was scheduled successfully
    await prisma.newsletter.update({
      where: { id: args.id },
      data: { scheduled: true },
    });
    logger.info(`Scheduled job - ${jobName}`);
  } catch (error) {
    await newsletterQueue.remove(args.id, { removeChildren: true });
    logger.error(`Error Scheduling job ${args.id}`);
    throw error;
  }
}

export async function createBulkNewsletterJob(
  payload: {
    args: { id: string; groups: string };
    opts: CreateScheduleOption;
  }[]
) {
  try {
    await newsletterQueue.addBulk(
      payload.map(({ args, opts }) => {
        const jobName = `newsletter-${args.id.slice(-10)}`;
        logger.info(`Scheduling ${jobName} job...`);
        // calculate date delay
        const scheduleDelay = new Date(opts.scheduleAt).getTime() - Date.now();
        const backoffDelay =
          scheduleDelay > 5 * 60 * 1000 ? 5 * 60 * 1000 : scheduleDelay;
        if (opts.repeatable) {
          const pattern = `${opts?.pattern?.sec ?? "*"} ${
            opts?.pattern?.min ?? "*"
          } ${opts?.pattern?.hr ?? "*"} ${opts?.pattern?.dom ?? "*"} ${
            opts?.pattern?.mon ?? "*"
          } ${opts?.pattern?.dow ?? "*"}`;

          return {
            name: jobName,
            data: args,
            opts: {
              jobId: args.id,
              attempts: opts.retryAttempts,
              backoff: {
                type: opts.retryStrategy as RetryStrategy,
                delay: backoffDelay,
              },
              removeOnComplete: {
                age: 1 * 3600, // 1 hour
              },
              removeOnFail: {
                age: 24 * 3600, // keep up to 24 hours
              },
              repeat: {
                startDate: opts?.startDate ? new Date(String(opts.startDate)) : undefined,
                endDate: opts?.endDate ? new Date(String(opts.endDate)) : undefined,
                immediately: opts.immediately,
                limit: opts.limit,
                ...(opts.repeatStrategy === RepeatStrategy.EVERY
                  ? {
                      every: opts?.interval ?? scheduleDelay,
                    }
                  : {
                      pattern,
                    }),
              },
            },
          };
        } else {
          // add delay and schedule job
          return {
            name: jobName,
            data: args,
            opts: {
              jobId: args.id,
              delay: scheduleDelay,
              attempts: opts.retryAttempts,
              backoff: {
                type: opts.retryStrategy as RetryStrategy,
                delay: backoffDelay,
              },
              removeOnComplete: {
                age: 1 * 3600, // 1 hour
              },
              removeOnFail: {
                age: 24 * 3600, // keep up to 24 hours
              },
            },
          };
        }
      })
    );
    // update prisma to show that the job was scheduled successfully
    const jobs = payload.map((job) => job.args.id);
    await prisma.newsletter.updateMany({
      where: { id: { in: jobs } },
      data: { scheduled: true },
    });
    logger.info(`${jobs.length} Job(s) Scheduled`);
  } catch (error: any) {
    logger.error(`Error Scheduling job ${error.message}`);
    throw error;
  }
}
