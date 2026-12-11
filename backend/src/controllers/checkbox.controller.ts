import type { Request, Response } from "express";
import type { Server } from "socket.io";

import {
  checkCheckbox,
  getCheckboxesByPage,
  uncheckCheckbox,
} from "../services/checkbox.service.js";

export const getCheckboxesHandler = async (req: Request, res: Response) => {
  try {
    const { page } = req.query;

    const result = await getCheckboxesByPage(Number(page));
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({
      message: error instanceof Error ? error.message : "unable to fetch page",
    });
  }
};

export const checkCheckboxHandler = async (req: Request, res: Response) => {
  try {
    const { index } = req.body;

    const checkBoxIndex = Number(index);
    await checkCheckbox(checkBoxIndex);

    const io = req.app.get("io") as Server;

    io.emit("checkbox:updated", {
      index: checkBoxIndex,
      checked: true,
    });

    return res.status(200).json({
      success: true,
      message: "Checkbox checked successfully",
    });
  } catch (error) {
    return res.status(400).json({
      message:
        error instanceof Error ? error.message : "unable to check checkBox",
    });
  }
};

export const uncheckCheckboxHandler = async (req: Request, res: Response) => {
  try {
    const { index } = req.body;

    const uncheckCheckboxIndex = Number(index);
    await uncheckCheckbox(uncheckCheckboxIndex);

    const io = req.app.get("io") as Server;

    io.emit("checkbox:updated", {
      index: uncheckCheckboxIndex,
      checked: false,
    });

    return res.status(200).json({
      success: true,
      message: "Checkbox unchecked successfully",
    });
  } catch (error) {
    return res.status(400).json({
      message:
        error instanceof Error ? error.message : "unable to uncheck checkBox",
    });
  }
};
