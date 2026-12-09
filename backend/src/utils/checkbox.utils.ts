export const isValidCheckboxIndex = (index: number): boolean => {
  return Number.isInteger(index) && index >= 0 && index < 1_000_000;
};
