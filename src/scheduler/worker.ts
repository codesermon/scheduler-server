import { Worker } from "bullmq";
import { prisma } from "../db";
import { transporter } from "../nodemailer";
import logger from "../logger";
import { redisClientWorker } from "../redis";
import Graceful from '@ladjs/graceful'

export const newsletterWorker = new Worker(
  "Newsletters",
  async (job) => {
    const { id, groups, retry } = job.data;
    logger.info(`Processing newsletter job ${job.id}`);
    // get newsletter from newsletter
    const newsletter = await prisma.newsletter.findFirstOrThrow({
      where: { id },
    });
    let recipients: string[] = [];
    if (retry) {
      // Fetch only failed recipients from DB
      const result = await prisma.failedRecipient.findMany({
        where: { newsletterId: id },
        select: { email: true },
      });
      recipients = result.map((item) => item.email);
    } else {
      // Fetch all recipients from DB
      const _groups = groups.split(",");
      const result = await prisma.subscriber.findMany({
        where: { groups: { some: { id: { in: _groups } } } },
        select: { email: true },
      });
      const uniqueSet = new Set<string>(result.map((item) => item.email));
      recipients = Array.from(uniqueSet);
    }

    if (recipients.length === 0) {
      logger.info(`Job failed, No recipients found for job ${job.id}`);
      throw new Error(`Job failed, No recipients found for job ${job.id}`);
    }

    // Prepare email promises for sending in bulk
    const emailPromises = recipients.map((recipient) =>
      transporter
        .sendMail({
          from: process.env.EMAIL_USER,
          to: recipient?.trim(), // list of receivers
          subject: newsletter.subject, // Subject line
          html: newsletter.htmlContent,
        })
        .then(() => ({ recipient, success: true }))
        .catch(() => ({ recipient, success: false }))
    );
    // Handle results
    const results = await Promise.all(emailPromises);

    // get failed recipients
    const failedEmails = results
      .filter((res) => !res.success)
      .map((res) => res.recipient);
    // check if the some recipients failed and retry the job
    if (failedEmails.length > 0) {
      logger.warn(
        `Some emails failed: ${failedEmails.join(", ")}. Rescheduling...`
      );
      // success recipients
      const successEmails = results
        .filter((res) => res.success)
        .map((res) => res.recipient);
      // delete all successful failed recipients
      await prisma.failedRecipient.deleteMany({
        where: { email: { in: successEmails } },
      });
      // update failed recipients
      await prisma.failedRecipient.createMany({
        data: failedEmails.map((email) => ({
          email,
          newsletterId: newsletter.id,
        })),
        skipDuplicates: true,
      });
      // Add a retry job
      await job.updateData({ ...job.data, retry: true });
      throw new Error(`Some emails failed, rescheduled job - ${job.id} for retry.`);
    }
    logger.info(`Successfully processed newsletter job ${job.id}`);
  },
  { connection: redisClientWorker, concurrency: 20 }
);


// graceful shutdown
const graceful = new Graceful({ 
  customHandlers: [ () => newsletterWorker.close()],
  logger: logger
});
graceful.listen();