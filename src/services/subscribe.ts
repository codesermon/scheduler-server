import { prisma } from "../db";

export const getNewsletterGroups = async () => {
  try {
    const result = await prisma.newsletterGroup.findMany({
      where: { subscriber: { some: {} } },
    });
    return { data: result, status: 200 };
  } catch (error) {
    return {
      data: "Error occurred, trying to get groups",
      status: 500,
    };
  }
};
