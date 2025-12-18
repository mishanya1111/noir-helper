export type GameStage = "setup" | "character_selection" | "placement" | "game";

export interface Character {
  id: number;
  name: string;
  image: string;
}

// Определяем доступные фигуры и их цвета
export type MarkShape = "square" | "triangle" | "circle" | "cross" | "star";

export interface BoardCell {
  character: Character | null;
  isDead: boolean;
  isExonerated: boolean;
  isPlayer?: boolean;
  isAlly?: boolean;
  marks: MarkShape[]; // Массив активных меток на карточке
}

export interface GridSettings {
  rows: number;
  cols: number;
}

// Расширяем инструменты для каждой фигуры
export type Tool = "default" | "mark_self" | "mark_allies" | MarkShape;
