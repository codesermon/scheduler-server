import { prisma } from "../../db";
import logger from "../../logger";
import { createBulkNewsletterJob } from "../../scheduler";
import { CreateScheduleOption } from "../../types";
import { parentPort }  from 'worker_threads'

(async () => {
    try {
        logger.info("Checking for available newsletter jobs...");
        const result = await prisma.newsletter.findMany({ where: { scheduled: false}, include: {
            groups: { select: { id: true}}
        }})
        if(result.length === 0){
            if (parentPort) parentPort.postMessage('done');
            else process.exit(0);
        }
        // schedule jobs
        const payload = result.map(p => ({ args: {id: p.id, groups: p.groups.map(i => i.id).toString() }, opts: {...p.options as Object, scheduleAt: new Date(p.scheduleAt).toISOString() } as CreateScheduleOption}))
        await createBulkNewsletterJob(payload)
        // signal to parent that the job is done
        if (parentPort) parentPort.postMessage('done');
        else process.exit(0);
    } catch (error: any) {
        logger.error(`Bree scheduling jobs failed `, error.message)
        process.exit(1);
    }
  })();