import { Request, Response } from "express";
import { SignInSchema } from "../schema";
import { signInUser } from "../services/auth";



export const signInAuthController = async(req: Request, res: Response) => {
    const validationResult = SignInSchema.safeParse(req.body);
    if (!validationResult.success) {
        const issues = validationResult?.error?.issues?.map(err => err.message) ?? []
        return res.status(400).send(issues.toString())
    } 
    const result = await signInUser(validationResult.data)
    return res.status(result.status).send(result.data)
}