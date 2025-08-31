import express from "express";
import { getNewsletterGroupsController } from "../controllers/subscribe";

const router = express.Router();

router.get("/groups", getNewsletterGroupsController)

const subscribeRoute = router

export default subscribeRoute