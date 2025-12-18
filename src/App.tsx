import { useState, useEffect } from "react";
import allCharacters from "./data/characters.json";
import { shiftArray } from "./utils/gridUtils";
import type {
  GameStage,
  GridSettings,
  BoardCell,
  Tool,
  MarkShape,
} from "./types/game";

const markConfigs: { type: MarkShape; color: string; icon: string }[] = [
  { type: "square", color: "text-red-500", icon: "■" },
  { type: "triangle", color: "text-yellow-500", icon: "▲" },
  { type: "circle", color: "text-purple-500", icon: "●" },
  { type: "cross", color: "text-orange-500", icon: "✖" },
  { type: "star", color: "text-cyan-500", icon: "★" },
];

function App() {
  const [stage, setStage] = useState<GameStage>("setup");
  const [gridSize, setGridSize] = useState<GridSettings>({ rows: 5, cols: 5 });
  const [selectedChars, setSelectedChars] = useState<number[]>([]);
  const [activeTool, setActiveTool] = useState<Tool>("default");

  const [board, setBoard] = useState<BoardCell[][]>([]);
  const [placingIdx, setPlacingIdx] = useState(0);

  // Текущий персонаж, которого нужно разместить (на этапе расстановки)
  const currentPlacingChar =
    typeof selectedChars[placingIdx] !== "undefined"
      ? allCharacters.find((ch) => ch.id === selectedChars[placingIdx]) || null
      : null;

  const charLimit = gridSize.rows * gridSize.cols;

  // Инициализация поля при переходе к расстановке
  useEffect(() => {
    if (stage === "placement") {
      const emptyBoard = Array(gridSize.rows)
        .fill(null)
        .map(() =>
          Array(gridSize.cols)
            .fill(null)
            .map(() => ({
              character: null,
              isDead: false,
              isExonerated: false,
              marks: [],
            }))
        );
      setBoard(emptyBoard);
      setPlacingIdx(0);
    }
  }, [stage, gridSize]);

  const toggleCharacter = (id: number) => {
    if (selectedChars.includes(id)) {
      setSelectedChars(selectedChars.filter((charId) => charId !== id));
    } else if (selectedChars.length < charLimit) {
      setSelectedChars([...selectedChars, id]);
    }
  };

  const handleCellClick = (r: number, c: number) => {
    if (stage === "placement") {
      if (!board || !board[r] || !board[r][c]) return;
      if (board[r][c].character) return;

      const charData = allCharacters.find(
        (ch) => ch.id === selectedChars[placingIdx]
      );
      if (!charData) return;

      const newBoard = board.map((row) => row.map((cell) => ({ ...cell })));
      newBoard[r][c].character = charData;
      setBoard(newBoard);

      // Если ещё есть выбранные персонажи — увеличиваем индекс, иначе переходим в игру
      if (placingIdx + 1 < selectedChars.length) {
        setPlacingIdx(placingIdx + 1);
      } else {
        setStage("game");
      }
    } else if (stage === "game") {
      if (!board[r][c].character) return;
      const newBoard = board.map((row) =>
        row.map((cell) => ({ ...cell, marks: cell.marks || [] }))
      );
      const cell = newBoard[r][c];

      // Логика новых меток-фигур
      const isShapeTool = markConfigs.some((m) => m.type === activeTool);

      if (isShapeTool) {
        const shape = activeTool as MarkShape;
        if (cell.marks.includes(shape)) {
          cell.marks = cell.marks.filter((m) => m !== shape);
        } else {
          cell.marks.push(shape);
        }
      }
      // Существующая логика инструментов
      else if (activeTool === "mark_self") {
        newBoard.forEach((row) => row.forEach((c) => (c.isPlayer = false)));
        cell.isPlayer = true;
        setActiveTool("default");
      } else if (activeTool === "mark_allies") {
        cell.isAlly = !cell.isAlly;
      } else {
        // Цикл статусов
        if (!cell.isExonerated && !cell.isDead) cell.isExonerated = true;
        else if (cell.isExonerated) {
          cell.isExonerated = false;
          cell.isDead = true;
        } else cell.isDead = false;
      }
      setBoard(newBoard);
    }
  };

  const shiftRow = (rowIndex: number, direction: "forward" | "backward") => {
    const newBoard = [...board];
    newBoard[rowIndex] = shiftArray(newBoard[rowIndex], direction);
    setBoard(newBoard);
  };

  const shiftCol = (colIndex: number, direction: "forward" | "backward") => {
    const colData = board.map((row) => row[colIndex]);
    const shiftedCol = shiftArray(colData, direction);
    const newBoard = board.map((row, rIdx) =>
      row.map((cell, cIdx) => (cIdx === colIndex ? shiftedCol[rIdx] : cell))
    );
    setBoard(newBoard);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100 md:p-4 md:p-8 transition-colors duration-500">
      <header className="text-center mb-10">
        <h1 className="text-4xl md:text-6xl font-black tracking-[0.2em] uppercase italic border-b-4 border-white inline-block px-4 md:px-8 py-2">
          Noir
        </h1>
      </header>

      {/* ЭТАП 1: НАСТРОЙКА РАЗМЕРА */}
      {stage === "setup" && (
        <div className="max-w-md mx-auto bg-zinc-900 border border-zinc-800 p-8 rounded-2xl shadow-2xl">
          <h2 className="text-xl mb-8 text-center uppercase tracking-widest">
            Размер площадки
          </h2>
          <div className="grid grid-cols-2 gap-6 mb-10">
            {[5, 6].map((size) => (
              <button
                key={size}
                onClick={() => {
                  setGridSize({ rows: size, cols: size });
                  setSelectedChars([]);
                }}
                className={`p-6 rounded-xl border-2 transition-all ${
                  gridSize.rows === size
                    ? "border-white bg-white text-black"
                    : "border-zinc-700 hover:border-zinc-500"
                }`}
              >
                {size} x {size}
              </button>
            ))}
          </div>
          <button
            onClick={() => setStage("character_selection")}
            className="w-full py-4 bg-red-700 text-white font-black rounded-xl uppercase tracking-widest hover:bg-red-600"
          >
            К выбору героев
          </button>
        </div>
      )}

      {/* ЭТАП 2: ВЫБОР ПЕРСОНАЖЕЙ */}
      {stage === "character_selection" && (
        <div className="max-w-7xl px-2 mx-auto">
          <div className="flex justify-between items-center mb-8 sticky top-0 bg-[#050505] py-4 z-20 border-b border-zinc-800">
            <h2 className="text-2xl font-bold uppercase">
              Выбрано: {selectedChars.length} / {charLimit}
            </h2>
            <button
              disabled={selectedChars.length !== charLimit}
              onClick={() => setStage("placement")}
              className={`px-10 py-3 rounded-lg font-black uppercase ${
                selectedChars.length === charLimit
                  ? "bg-white text-black"
                  : "bg-zinc-800 text-zinc-600 opacity-50"
              }`}
            >
              Перейти к расстановке
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {allCharacters.map((char) => {
              const isSelected = selectedChars.includes(char.id);
              return (
                <div
                  key={char.id}
                  onClick={() => toggleCharacter(char.id)}
                  className={`relative cursor-pointer rounded-xl border-2 transition-all ${
                    isSelected
                      ? "border-white scale-105"
                      : "border-zinc-800 opacity-60"
                  }`}
                >
                  <img
                    src={char.image}
                    alt={char.name}
                    className="w-full aspect-[3/4] object-cover rounded-lg"
                  />
                  <div className="absolute bottom-0 w-full bg-black/80 p-2 text-center text-xs font-bold uppercase">
                    {char.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {(stage === "placement" || stage === "game") && (
        <div className="max-w-5xl mx-auto flex flex-col items-center px-4 w-full">
          {stage === "placement" && currentPlacingChar && (
            <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
              <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-lg overflow-hidden border-2 border-zinc-800">
                <img
                  src={currentPlacingChar.image}
                  alt={currentPlacingChar.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-left">
                <div className="text-xs text-zinc-400 uppercase">
                  Текущий персонаж
                </div>
                <div className="text-lg sm:text-2xl font-bold">
                  {currentPlacingChar.name}
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  #{placingIdx + 1} из {selectedChars.length}
                </div>
              </div>
            </div>
          )}
          {/* Панель инструментов (Toolbar) */}
          {stage === "game" && (
            <div className="max-w-5xl mx-auto mb-8 space-y-4">
              <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl">
                <div className="text-zinc-500 uppercase text-[10px] font-bold w-full text-center mb-2">
                  Инструменты пометки
                </div>

                <div className="flex justify-center gap-2 mb-2">
                  <button
                    onClick={() =>
                      setActiveTool(
                        activeTool === "mark_self" ? "default" : "mark_self"
                      )
                    }
                    className={`px-3 py-1 rounded border text-[10px] uppercase font-bold ${
                      activeTool === "mark_self"
                        ? "bg-blue-600 border-blue-400"
                        : "bg-zinc-800 border-zinc-700"
                    }`}
                  >
                    Я
                  </button>
                  <button
                    onClick={() =>
                      setActiveTool(
                        activeTool === "mark_allies" ? "default" : "mark_allies"
                      )
                    }
                    className={`px-3 py-1 rounded border text-[10px] uppercase font-bold ${
                      activeTool === "mark_allies"
                        ? "bg-green-600 border-green-400"
                        : "bg-zinc-800 border-zinc-700"
                    }`}
                  >
                    Союзники
                  </button>
                </div>

                <div className="flex flex-wrap justify-center gap-2">
                  {markConfigs.map((m) => (
                    <button
                      key={m.type}
                      onClick={() =>
                        setActiveTool(
                          activeTool === m.type ? "default" : m.type
                        )
                      }
                      className={`px-3 py-1 rounded border text-lg transition-all ${
                        activeTool === m.type
                          ? "bg-zinc-700 border-white"
                          : "bg-zinc-800 border-zinc-700"
                      } ${m.color}`}
                    >
                      {m.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="relative w-full px-9 sm:p-12 bg-zinc-900 rounded-3xl border border-zinc-800 shadow-2xl overflow-auto">
            {/* Навигация сдвигов (оставляем твою логику) */}
            {stage === "game" && (
              <>
                <div className="absolute left-1 sm:left-2 top-12 bottom-12 flex flex-col justify-around">
                  {Array(gridSize.rows)
                    .fill(0)
                    .map((_, i) => (
                      <button
                        key={i}
                        onClick={() => shiftRow(i, "backward")}
                        className="w-8 h-8 hover:text-red-500 text-xl"
                      >
                        ◀
                      </button>
                    ))}
                </div>
                <div className="absolute right-1 sm:right-2 top-12 bottom-12 flex flex-col justify-around">
                  {Array(gridSize.rows)
                    .fill(0)
                    .map((_, i) => (
                      <button
                        key={i}
                        onClick={() => shiftRow(i, "forward")}
                        className="w-8 h-8 hover:text-red-500 text-xl"
                      >
                        ▶
                      </button>
                    ))}
                </div>
              </>
            )}
            {stage === "game" && (
              <div className=" top-2 left-4 right-4 sm:left-12 sm:right-12 flex justify-around">
                {Array(gridSize.cols)
                  .fill(0)
                  .map((_, i) => (
                    <button
                      key={i}
                      onClick={() => shiftCol(i, "backward")}
                      className="w-8 h-8 hover:text-red-500 text-xl"
                    >
                      ▲
                    </button>
                  ))}
              </div>
            )}

            <div
              className="grid gap-2 sm:gap-4"
              style={{
                gridTemplateColumns: `repeat(${gridSize.cols}, minmax(0, 1fr))`,
              }}
            >
              {board.map((row, r) =>
                row.map((cell, c) => {
                  // Определяем цвет рамки на основе статуса маркировки
                  let markerClass = "border-zinc-800";
                  if (cell.isPlayer)
                    markerClass =
                      "border-blue-500 ring-4 ring-blue-500/30 scale-105 z-10 shadow-[0_0_20px_rgba(59,130,246,0.5)]";
                  else if (cell.isAlly)
                    markerClass =
                      "border-green-500 ring-4 ring-green-500/30 z-10 shadow-[0_0_20px_rgba(34,197,94,0.5)]";
                  else if (cell.isExonerated)
                    markerClass = "border-zinc-100 ring-2 ring-white/50";

                  return (
                    <div
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      className={`w-full aspect-[3/4] min-h-[40px] sm:w-24 sm:h-32 border-2 rounded-lg relative overflow-hidden transition-all duration-300 cursor-pointer z-10
                        ${
                          !cell.character
                            ? "border-dashed border-zinc-700 bg-zinc-800/30 hover:bg-zinc-800"
                            : markerClass
                        }
                        ${cell.isDead ? "opacity-30 grayscale scale-95" : ""}
                        ${
                          activeTool !== "default" ? "hover:brightness-125" : ""
                        }
                      `}
                    >
                      {cell.character && (
                        <>
                          <img
                            src={cell.character.image}
                            className="w-full h-full object-cover"
                            alt=""
                          />

                          {/* ОТОБРАЖЕНИЕ ФИГУР-МЕТОК (В верхней части карточки) */}
                          <div className="absolute top-1 left-1 right-1 flex flex-wrap gap-1 justify-start pointer-events-none">
                            {cell.marks?.map((mark) => {
                              const config = markConfigs.find(
                                (m) => m.type === mark
                              );
                              return (
                                <span
                                  key={mark}
                                  className={`${config?.color} text-2xl  drop-shadow-[0_2px_2px_rgba(0,0,0,1)]`}
                                >
                                  {config?.icon}
                                </span>
                              );
                            })}
                          </div>

                          <div
                            className={`absolute inset-0 bg-red-900/40 flex items-center justify-center transition-opacity ${
                              cell.isDead ? "opacity-100" : "opacity-0"
                            }`}
                          >
                            <span className="border-2 border-white px-1 font-black uppercase -rotate-12 text-[10px]">
                              Погиб
                            </span>
                          </div>

                          <div
                            className={`absolute bottom-0 w-full p-1 text-center font-bold text-[8px] uppercase ${
                              cell.isPlayer
                                ? "bg-blue-600"
                                : cell.isAlly
                                ? "bg-green-600"
                                : "bg-black/80"
                            }`}
                          >
                            {cell.character.name}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            {stage === "game" && (
              <div className=" bottom-2 left-4 right-4 sm:left-12 sm:right-12 flex justify-around">
                {Array(gridSize.cols)
                  .fill(0)
                  .map((_, i) => (
                    <button
                      key={i}
                      onClick={() => shiftCol(i, "forward")}
                      className="w-8 h-8 hover:text-red-500 text-xl"
                    >
                      ▼
                    </button>
                  ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setStage("setup")}
            className="mt-12 text-zinc-600 hover:text-red-500 uppercase text-[10px] tracking-widest transition-colors"
          >
            Вернуться в меню
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
