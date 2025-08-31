import { Request, Response } from "express";
import { SchedulePayload } from "../types";
import { scheduleEmail } from "../services/schedule";
import { JobScheduleSchema } from "../schema";



export const scheduleEmailController = async(req: Request, res: Response) => {
    const validationResult = JobScheduleSchema.safeParse(req.body);
    if (!validationResult.success) {
        const issues = validationResult?.error?.issues?.map(err => err.message) ?? []
        return res.status(400).send(issues.toString())
    } 
    const result = await scheduleEmail(validationResult.data as SchedulePayload)
    return res.status(result.status).send(result.data)
}