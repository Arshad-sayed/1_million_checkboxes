import { Router } from "express";
import {
  checkCheckboxHandler,
  getCheckboxesHandler,
  uncheckCheckboxHandler,
} from "../controllers/checkbox.controller.js";
import { authenticateSession } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", getCheckboxesHandler);

router.post("/check", authenticateSession, checkCheckboxHandler);

router.post("/uncheck", authenticateSession, uncheckCheckboxHandler);

export default router;
