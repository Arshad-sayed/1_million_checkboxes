import type { Request, Response } from "express";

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

    await checkCheckbox(index);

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

    await uncheckCheckbox(Number(index));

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
