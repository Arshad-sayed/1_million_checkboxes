import type { Request, Response } from "express";
import { createSession } from "../services/auth.service.js";

export const loginHandler = async (req: Request, res: Response) => {
  const AUTHBASE_URL = process.env.AUTHBASE_URL;
  const CLIENT_ID = process.env.CLIENT_ID;

  if (!AUTHBASE_URL || !CLIENT_ID) {
    return res.status(500).json({
      message: "Authbase configuration is missing",
    });
  }

  const loginUrl = `${AUTHBASE_URL}/o/authenticate?client_id=${CLIENT_ID}`;

  return res.redirect(loginUrl);
};

export const callbackHandler = async (req: Request, res: Response) => {
  const { code } = req.query;

  if (!code || typeof code !== "string") {
    return res.status(400).json({
      message: "Authorization code is missing",
    });
  }

  const AUTHBASE_URL = process.env.AUTHBASE_URL;
  const CLIENT_SECRET = process.env.CLIENT_SECRET;

  if (!AUTHBASE_URL || !CLIENT_SECRET) {
    return res.status(500).json({
      message: "Authbase configuration is missing",
    });
  }

  const tokenExchangeResult = await fetch(`${AUTHBASE_URL}/o/tokeninfo`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      code,
      client_secret: CLIENT_SECRET,
    }),
  });

  const tokens = await tokenExchangeResult.json();

  if (!tokenExchangeResult.ok) {
    return res.status(tokenExchangeResult.status).json(tokens);
  }

  const userResponse = await fetch(`${AUTHBASE_URL}/o/userinfo`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${tokens.access_token}`,
    },
  });

  const user = await userResponse.json();

  if (!userResponse.ok) {
    return res.status(userResponse.status).json(user);
  }

  const sessionId = await createSession(user.sub);

  res.cookie("sessionId", sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000,
  });

  return res.redirect(process.env.FRONTEND_URL || "http://localhost:5173");
};
