import { Request, Response } from "express";
import { getNewsletterGroups } from "../services/subscribe";



export const getNewsletterGroupsController = async(req: Request, res: Response) => {
    const result = await getNewsletterGroups()
    return res.status(result.status).send(result.data)
}