import express from "express";
import { signInAuthController } from "../controllers/auth";

const router = express.Router();

router.post("/", signInAuthController)

const authRoute = router

export default authRoute