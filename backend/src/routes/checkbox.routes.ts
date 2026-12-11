import { Router } from "express";
import {
  checkCheckboxHandler,
  getCheckboxesHandler,
  uncheckCheckboxHandler,
} from "../controllers/checkbox.controller.js";
import { authenticateSession } from "../middlewares/auth.middleware.js";
import { checkBoxRateLimit } from "../middlewares/rate-limit.middleware.js";
const router = Router();

router.get("/", getCheckboxesHandler);

router.post(
  "/check",
  authenticateSession,
  checkBoxRateLimit,
  checkCheckboxHandler,
);

router.post(
  "/uncheck",
  authenticateSession,
  checkBoxRateLimit,
  uncheckCheckboxHandler,
);

export default router;
