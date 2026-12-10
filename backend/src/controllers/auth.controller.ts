import type { Request, Response } from "express";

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
