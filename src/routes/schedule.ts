import express from "express";
import { scheduleEmailController } from "../controllers/schedule";

const router = express.Router();

router.post("/", scheduleEmailController)

const scheduleRoute = router

export default scheduleRoute