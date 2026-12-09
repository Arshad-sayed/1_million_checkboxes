import redis from "../config/redis.js";

export const checkCheckbox = async (index: number) => {
  await redis.hset("checkboxes", index.toString(), "1");
};

export const uncheckCheckbox = async (index: number) => {
  await redis.hdel("checkboxes", index.toString());
};

export const getCheckedCheckboxes = async () => {
  return await redis.hkeys("checkboxes");
};
