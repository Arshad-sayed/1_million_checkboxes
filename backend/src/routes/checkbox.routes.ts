import { Router } from "express";
import {
  checkCheckboxHandler,
  getCheckboxesHandler,
  uncheckCheckboxHandler,
} from "../controllers/checkbox.controller.js";

const router = Router();

router.get("/", getCheckboxesHandler);

router.post("/check", checkCheckboxHandler);

router.post("/uncheck", uncheckCheckboxHandler);

export default router;
