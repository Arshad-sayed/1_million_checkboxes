import redis from "../config/redis.js";
import { isValidCheckboxIndex } from "../utils/checkbox.utils.js";

const PAGE_SIZE = 500;

export const checkCheckbox = async (index: number) => {
  if (!isValidCheckboxIndex(index)) {
    throw new Error("Invalid checkbox index");
  }
  await redis.hset("checkboxes", index.toString(), "1");
};

export const uncheckCheckbox = async (index: number) => {
  if (!isValidCheckboxIndex(index)) {
    throw new Error("Invalid checkbox index");
  }
  await redis.hdel("checkboxes", index.toString());
};

export const getCheckboxesByPage = async (page: number) => {
  if (!Number.isInteger(page) || page < 1 || page > 2000) {
    throw new Error("Invalid page number");
  }

  const startIndex = (page - 1) * PAGE_SIZE;

  const endIndex = Math.min(startIndex + PAGE_SIZE - 1, 999_999);

  const indexes = Array.from({ length: endIndex - startIndex + 1 }, (_, i) => {
    return (startIndex + i).toString();
  });

  const checkedStates = await redis.hmget("checkboxes", ...indexes);

  return indexes.map((index, i) => ({
    index: Number(index),
    checked: checkedStates[i] === "1",
  }));
};
