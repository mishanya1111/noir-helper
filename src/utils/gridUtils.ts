// src/utils/gridUtils.ts
import type { BoardCell } from "../types/game";

// Сдвиг массива (ряда или колонки)
export const shiftArray = (
  arr: BoardCell[],
  direction: "forward" | "backward"
) => {
  const newArr = [...arr];
  if (direction === "forward") {
    const last = newArr.pop()!;
    newArr.unshift(last);
  } else {
    const first = newArr.shift()!;
    newArr.push(first);
  }
  return newArr;
};
