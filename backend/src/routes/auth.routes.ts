import { Router } from "express";
import {
  callbackHandler,
  loginHandler,
} from "../controllers/auth.controller.js";

const authRouter = Router();

authRouter.get("/login", loginHandler);
authRouter.get("/callback", callbackHandler);

export default authRouter;
