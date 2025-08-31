import { prisma } from "../db";
import { createNewsletterJob } from "../scheduler";
import { SchedulePayload } from "../types";

export const scheduleEmail = async (body: SchedulePayload) => {
  try {
    const {
      groups,
      scheduleAt,
      subject,
      htmlContent,
      jsonContent,
      repeatable,
      retryAttempts,
      retryStrategy,
      options,
    } = body;
    const opts = {
      ...options,
      repeatable,
      retryAttempts,
      retryStrategy,
    };
    const result = await prisma.newsletter.create({
      data: {
        scheduleAt,
        subject,
        htmlContent,
        jsonContent,
        options: opts,
        groups: {
          connect: groups.map((groupId: string) => ({ id: groupId })),
        },
      },
    });
    // schedule job here
    createNewsletterJob(
      { id: result.id, groups: groups.toString() },
      { ...opts, scheduleAt: body.scheduleAt }
    );
    // return response
    return { data: result, status: 200 };
  } catch (error) {
    return {
      data: "Error occurred, trying to schedule email newsletter",
      status: 500,
    };
  }
};
