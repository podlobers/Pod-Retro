import { useEffect, useMemo, useRef, useState } from "react";
import type { SetStateAction } from "react";
import "@openpageflip/core/styles.css";
import { type Book, FlipBook, Page } from "@openpageflip/react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { editionLabel, magazineTitle, pages } from "./magazine";
import type { CrosswordInteraction, MagazinePage, PageInteraction, QuizArtworkInteraction, QuizInteraction } from "./magazine";

type CrosswordCell = { solution: string; number?: number };

function normalizeAnswer(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function getCrosswordGrid(activity: CrosswordInteraction) {
  const grid: (CrosswordCell | null)[][] = Array.from({ length: activity.rows }, () => Array(activity.cols).fill(null));
  const numbers = new Map<string, number>();
  activity.entries.forEach((entry, index) => {
    const key = `${entry.row}-${entry.col}`;
    if (!numbers.has(key)) numbers.set(key, index + 1);
    const answer = normalizeAnswer(entry.answer || "");
    [...answer].forEach((letter, offset) => {
      const row = entry.row + (entry.direction === "down" ? offset : 0);
      const col = entry.col + (entry.direction === "across" ? offset : 0);
      if (row >= 0 && row < activity.rows && col >= 0 && col < activity.cols) {
        grid[row][col] = { solution: letter, number: numbers.get(`${row}-${col}`) };
      }
    });
  });
  return grid;
}

function InteractiveActivity({ page, onClose }: { page: MagazinePage; onClose: () => void }) {
  const activity = page.interaction as PageInteraction | undefined;
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [crosswordValues, setCrosswordValues] = useState<Record<string, string>>({});
  const [activeClue, setActiveClue] = useState<number | null>(null);

  if (!activity) return null;

  const isQuiz = activity.type === "quiz";
  const quiz = isQuiz ? activity as QuizInteraction : null;
  const crossword = !isQuiz ? activity as CrosswordInteraction : null;
  const allAnswered = !!quiz && quiz.questions.length > 0 && quiz.questions.every((q) => quizAnswers[q.id]);
  let result: { title: string; description: string } | null = null;
  if (quiz && allAnswered) {
    const scores: Record<string, number> = {};
    quiz.questions.forEach((q) => {
      const choice = q.choices.find((item) => item.id === quizAnswers[q.id]);
      Object.entries(choice?.points || {}).forEach(([key, points]) => { scores[key] = (scores[key] || 0) + points; });
    });
    const winner = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]?.[0];
    result = winner ? quiz.outcomes[winner] || null : null;
  }

  const grid: (CrosswordCell | null)[][] = crossword ? getCrosswordGrid(crossword) : [];
  const crosswordComplete = !!crossword && crossword.entries.every((entry) => {
    const answer = normalizeAnswer(entry.answer || "");
    return answer.length > 0 && [...answer].every((letter, offset) => {
      const row = entry.row + (entry.direction === "down" ? offset : 0);
      const col = entry.col + (entry.direction === "across" ? offset : 0);
      return crosswordValues[`${row}-${col}`] === letter;
    });
  });

  function resetActivity() {
    setQuizAnswers({});
    setCrosswordValues({});
    setActiveClue(null);
  }

  return (
    <section className="activity-panel" aria-label={`Atividade: ${activity.title}`}>
      <div className="activity-heading">
        <div><span className="activity-kicker">✦ INTERATIVIDADE PODRETRÔ ✦</span><h3>{activity.title}</h3>
          {"description" in activity && activity.description && <p>{activity.description}</p>}
        </div>
        <button className="activity-close" onClick={onClose} aria-label="Fechar atividade">×</button>
      </div>

      {quiz && <div className="quiz-content">
        {quiz.questions.map((question, index) => (
          <fieldset className="quiz-question" key={question.id}>
            <legend><b>{index + 1}.</b> {question.prompt}</legend>
            <div className="quiz-options">
              {question.choices.map((choice) => (
                <label className={`quiz-option ${quizAnswers[question.id] === choice.id ? "selected" : ""}`} key={choice.id}>
                  <input type="radio" name={`${page.id}-${question.id}`} value={choice.id} checked={quizAnswers[question.id] === choice.id} onChange={() => setQuizAnswers((old) => ({ ...old, [question.id]: choice.id }))} />
                  <span>{choice.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {result && <div className="quiz-result" aria-live="polite"><span>SEU RESULTADO É...</span><h4>{result.title}</h4><p>{result.description}</p><button onClick={resetActivity}>FAZER DE NOVO ↻</button></div>}
        {!allAnswered && <p className="activity-progress">{Object.keys(quizAnswers).length} de {quiz?.questions.length} perguntas respondidas</p>}
      </div>}

      {crossword && <div className="crossword-content">
        <div className="crossword-grid-wrap">
          <div className="crossword-grid" style={{ gridTemplateColumns: `repeat(${crossword.cols}, minmax(22px, 1fr))` }}>
            {grid.flatMap((row, r) => row.map((cell, c) => cell ? (
              <label className="crossword-cell" key={`${r}-${c}`}>
                {cell.number && <small>{cell.number}</small>}
                <input aria-label={`Linha ${r + 1}, coluna ${c + 1}`} maxLength={1} value={crosswordValues[`${r}-${c}`] || ""} onChange={(event) => setCrosswordValues((old) => ({ ...old, [`${r}-${c}`]: normalizeAnswer(event.target.value).slice(-1) }))} />
              </label>
            ) : <span className="crossword-block" key={`${r}-${c}`} />))}
          </div>
        </div>
        <div className="crossword-clues">
          <h4>PISTAS</h4>
          {crossword.entries.map((entry, index) => <button className={activeClue === index ? "active" : ""} key={`${entry.row}-${entry.col}-${index}`} onClick={() => setActiveClue(index)}><b>{index + 1}.</b> {entry.direction === "across" ? "→" : "↓"} {entry.clue}</button>)}
          {activeClue !== null && <p className="clue-tip">Preencha a resposta na grade. Use letras sem acentos.</p>}
          {crosswordComplete && <div className="crossword-success">✿ PARABÉNS! VOCÊ COMPLETOU A CRUZADINHA! ✿</div>}
          <button className="activity-reset" onClick={() => setCrosswordValues({})}>LIMPAR RESPOSTAS ↻</button>
        </div>
      </div>}
    </section>
  );
}



type QuizArtworkHitPosition = { left: string; top: string; width: string; height: string };

// Coordenadas percentuais sobre a arte original (1414 × 2000).
// Cada hotspot transparente cobre somente a linha impressa da alternativa.
const quizArtworkHitPositions: Record<string, QuizArtworkHitPosition[]> = {
  q1: [
    { left: "10.8%", top: "34.45%", width: "27%", height: "2.15%" },
    { left: "10.8%", top: "36.90%", width: "30%", height: "2.15%" },
    { left: "10.8%", top: "39.35%", width: "39%", height: "2.15%" },
    { left: "10.8%", top: "41.80%", width: "19%", height: "2.15%" },
    { left: "10.8%", top: "44.25%", width: "34%", height: "2.15%" },
    { left: "10.8%", top: "46.70%", width: "28%", height: "2.15%" }
  ],
  q2: [
    { left: "57.4%", top: "39.5%", width: "28%", height: "2.15%" },
    { left: "57.4%", top: "42.20%", width: "27.0%", height: "2.15%" },
    { left: "57.4%", top: "44.65%", width: "12%", height: "2.15%" },
    { left: "57.4%", top: "47.10%", width: "20.5%", height: "2.15%" },
    { left: "57.4%", top: "49.55%", width: "22%", height: "2.15%" },
    { left: "57.4%", top: "52.00%", width: "12.5%", height: "2.15%" }
  ],
  q3: [
    { left: "9.0%", top: "58.65%", width: "33.5%", height: "2.10%" },
    { left: "9.0%", top: "61.10%", width: "27.0%", height: "2.10%" },
    { left: "9.0%", top: "63.55%", width: "30%", height: "2.10%" },
    { left: "9.0%", top: "66.00%", width: "43.0%", height: "2.10%" },
    { left: "9.0%", top: "68.45%", width: "21%", height: "2.10%" },
    { left: "9.0%", top: "70.90%", width: "37.5%", height: "2.10%" }
  ],
  q4: [
    { left: "57.8%", top: "60.20%", width: "14%", height: "2.10%" },
    { left: "57.8%", top: "62.65%", width: "18%", height: "2.10%" },
    { left: "57.8%", top: "65.10%", width: "15%", height: "2.10%" },
    { left: "57.8%", top: "67.55%", width: "16%", height: "2.10%" },
    { left: "57.8%", top: "70.00%", width: "14%", height: "2.10%" },
    { left: "57.8%", top: "72.45%", width: "16%", height: "2.10%" }
  ],
  q5: [
    { left: "12.5%", top: "80%", width: "9%", height: "2.10%" },
    { left: "12.5%", top: "82.5%", width: "13%", height: "2.10%" },
    { left: "12.5%", top: "85%", width: "9%", height: "2.10%" },
    { left: "12.5%", top: "87.5%", width: "9%", height: "2.10%" },
    { left: "12.5%", top: "90%", width: "12.5%", height: "2.10%" },
    { left: "12.5%", top: "92.5%", width: "20%", height: "2.10%" }
  ]
};

function getQuizArtworkResult(activity: QuizArtworkInteraction, answers: Record<string, string>) {
  if (!activity.questions.length || !activity.questions.every((question) => Boolean(answers[question.id]))) return null;
  const scores: Record<string, number> = {};
  activity.questions.forEach((question) => {
    const choice = answers[question.id];
    if (choice) scores[choice] = (scores[choice] || 0) + 1;
  });
  const highestScore = Math.max(...Object.values(scores));
  const tied = new Set(Object.entries(scores).filter(([, score]) => score === highestScore).map(([key]) => key));
  // Em caso de empate, prevalece a letra marcada na pergunta respondida mais recentemente.
  const winner = [...activity.questions].reverse().map((question) => answers[question.id]).find((choice) => tied.has(choice));
  return winner ? activity.outcomes[winner] || null : null;
}

function QuizArtworkLayer({ activity, answers, onSelect }: {
  activity: QuizArtworkInteraction;
  answers: Record<string, string>;
  onSelect: (questionId: string, choiceId: string) => void;
}) {
  const result = getQuizArtworkResult(activity, answers);
  return (
    <div className="quiz-artwork-layer" aria-label="Alternativas interativas do quiz">
      {activity.questions.map((question) => {
        const positions = quizArtworkHitPositions[question.id] || [];
        return question.choices.map((choice, index) => {
          const position = positions[index];
          if (!position) return null;
          return (
            <button
              key={`${question.id}-${choice.id}`}
              type="button"
              data-opf-no-flip
              className={`quiz-artwork-hit ${answers[question.id] === choice.id ? "selected" : ""}`}
              style={position as CSSProperties}
              aria-label={`${question.prompt} ${choice.label}`}
              aria-pressed={answers[question.id] === choice.id}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onSelect(question.id, choice.id);
              }}
            />
          );
        });
      })}
      {result && (
        <div className="quiz-artwork-result-slot" aria-live="polite">
          <img src={result.image} alt={`Resultado do quiz: ${result.title}`} draggable="false" />
        </div>
      )}
    </div>
  );
}

function QuizArtworkPreview({ activity, answers, onSelect }: {
  activity: QuizArtworkInteraction;
  answers: Record<string, string>;
  onSelect: (questionId: string, choiceId: string) => void;
}) {
  return <QuizArtworkLayer activity={activity} answers={answers} onSelect={onSelect} />;
}

function QuizArtworkViewer({ page, activity, zoom, answers, onSelect, onReset }: {
  page: MagazinePage;
  activity: QuizArtworkInteraction;
  zoom: number;
  answers: Record<string, string>;
  onSelect: (questionId: string, choiceId: string) => void;
  onReset: () => void;
}) {
  const answeredCount = activity.questions.filter((question) => Boolean(answers[question.id])).length;

  return (
    <div className="quiz-artwork-viewer">
      <div className="quiz-artwork-scroll">
        <div className="quiz-artwork-stage" style={{ width: `${zoom * 100}%`, maxWidth: zoom === 1 ? "680px" : "none" }}>
          <img src={page.src} alt={page.alt} draggable="false" />
          <QuizArtworkLayer activity={activity} answers={answers} onSelect={onSelect} />
        </div>
      </div>
      <div className="crossword-artwork-tools quiz-artwork-tools">
        <p aria-live="polite">✦ {answeredCount} de {activity.questions.length} perguntas respondidas</p>
        <div className="crossword-artwork-tool-buttons">
          <button type="button" className="artwork-reset" data-opf-no-flip onClick={onReset}>
            LIMPAR RESPOSTAS ↻
          </button>
        </div>
      </div>
    </div>
  );
}

function getArtworkCrosswordCells(activity: CrosswordInteraction) {
  const cells = new Map<string, { row: number; col: number }>();
  activity.entries.forEach((entry) => {
    const length = entry.length || normalizeAnswer(entry.answer || "").length;
    for (let offset = 0; offset < length; offset += 1) {
      const row = entry.row + (entry.direction === "down" ? offset : 0);
      const col = entry.col + (entry.direction === "across" ? offset : 0);
      cells.set(`${row}-${col}`, { row, col });
    }
  });
  return [...cells.values()].sort((a, b) => a.row - b.row || a.col - b.col);
}

function getCrosswordProgress(activity: CrosswordInteraction, values: Record<string, string>) {
  const configuredEntries = activity.entries.filter((entry) => {
    const answer = normalizeAnswer(entry.answer || "");
    const expectedLength = entry.length || answer.length;
    return answer.length > 0 && answer.length === expectedLength;
  });

  const correctEntries = configuredEntries.filter((entry) => {
    const answer = normalizeAnswer(entry.answer || "");
    return [...answer].every((letter, offset) => {
      const row = entry.row + (entry.direction === "down" ? offset : 0);
      const col = entry.col + (entry.direction === "across" ? offset : 0);
      return values[`${row}-${col}`] === letter;
    });
  });

  const correctCellKeys = new Set<string>();
  correctEntries.forEach((entry) => {
    const answer = normalizeAnswer(entry.answer || "");
    [...answer].forEach((_, offset) => {
      const row = entry.row + (entry.direction === "down" ? offset : 0);
      const col = entry.col + (entry.direction === "across" ? offset : 0);
      correctCellKeys.add(`${row}-${col}`);
    });
  });

  return {
    correctCount: correctEntries.length,
    correctEntryIndexes: new Set(correctEntries.map((entry) => activity.entries.indexOf(entry))),
    totalCount: activity.entries.length,
    configuredCount: configuredEntries.length,
    correctCellKeys,
    isComplete: activity.entries.length > 0 && configuredEntries.length === activity.entries.length && correctEntries.length === activity.entries.length
  };
}

type CrosswordClueStrikeLine = { left: string; top: string; width: string };

// Cada pista é dividida em linhas individuais. As coordenadas são relativas
// à arte original (1414 × 2000), para que o risco acompanhe cada linha do texto
// mesmo quando a dica ocupa duas ou três linhas.
const crosswordClueStrikePositions: Record<number, CrosswordClueStrikeLine[]> = {
  1: [
    { left: "9.123%", top: "32.400%", width: "22.560%" },
    { left: "10.113%", top: "34.450%", width: "7.284%" }
  ],
  2: [
    { left: "8.628%", top: "36.800%", width: "20.297%" },
    { left: "10.113%", top: "38.800%", width: "13.013%" }
  ],
  3: [
    { left: "9.123%", top: "41.050%", width: "21.429%" },
    { left: "10.113%", top: "43.200%", width: "6.648%" }
  ],
  4: [
    { left: "8.487%", top: "45.300%", width: "22.914%" },
    { left: "10.325%", top: "47.550%", width: "11.740%" }
  ],
  5: [
    { left: "9.052%", top: "49.700%", width: "22.489%" },
    { left: "10.113%", top: "51.850%", width: "20.368%" },
    { left: "10.113%", top: "54.100%", width: "7.284%" }
  ],
  6: [
    { left: "8.982%", top: "76.150%", width: "31.895%" },
    { left: "10.396%", top: "78.200%", width: "11.315%" }
  ],
  7: [
    { left: "9.406%", top: "80.300%", width: "23.479%" }
  ],
  8: [
    { left: "8.557%", top: "56.250%", width: "22.277%" },
    { left: "10.113%", top: "58.450%", width: "7.284%" }
  ],
  9: [
    { left: "9.477%", top: "82.500%", width: "30.622%" },
    { left: "10.396%", top: "84.400%", width: "10.113%" }
  ],
  10: [
    { left: "46.181%", top: "68.050%", width: "27.086%" }
  ],
  11: [
    { left: "8.557%", top: "60.650%", width: "19.519%" },
    { left: "10.113%", top: "62.950%", width: "16.902%" }
  ],
  12: [
    { left: "46.252%", top: "70.100%", width: "27.511%" },
    { left: "48.091%", top: "72.200%", width: "6.931%" }
  ],
  13: [
    { left: "8.204%", top: "64.950%", width: "18.600%" },
    { left: "10.891%", top: "67.100%", width: "20.226%" },
    { left: "10.113%", top: "69.400%", width: "6.789%" }
  ],
  14: [
    { left: "46.181%", top: "74.250%", width: "27.157%" },
    { left: "48.515%", top: "76.500%", width: "26.308%" },
    { left: "48.020%", top: "78.400%", width: "4.597%" }
  ],
  15: [
    { left: "46.252%", top: "80.500%", width: "26.450%" },
    { left: "48.091%", top: "82.550%", width: "17.256%" }
  ],
  16: [
    { left: "46.252%", top: "84.650%", width: "27.298%" }
  ]
};

function CrosswordArtworkClueStrikes({ activity, correctEntries }: {
  activity: CrosswordInteraction;
  correctEntries: Set<number>;
}) {
  return (
    <div className="crossword-artwork-clue-strikes" aria-hidden="true">
      {activity.entries.map((entry, index) => {
        if (!correctEntries.has(index)) return null;
        const positions = crosswordClueStrikePositions[entry.number ?? index + 1];
        if (!positions) return null;
        return (
          <span className="crossword-clue-strike-group" key={`${entry.number ?? index + 1}`}>
            {positions.map((position, lineIndex) => (
              <span
                key={`${entry.number ?? index + 1}-line-${lineIndex}`}
                className="crossword-clue-strike"
                style={position}
              />
            ))}
          </span>
        );
      })}
    </div>
  );
}

function CrosswordArtworkPreview({ activity, values }: {
  activity: CrosswordInteraction;
  values: Record<string, string>;
}) {
  const cells = useMemo(() => getArtworkCrosswordCells(activity), [activity]);
  const progress = useMemo(() => getCrosswordProgress(activity, values), [activity, values]);

  return (
    <div className="crossword-artwork-preview" aria-hidden="true">
      <CrosswordArtworkClueStrikes activity={activity} correctEntries={progress.correctEntryIndexes} />
      <div
        className="crossword-artwork-preview-grid"
        style={{ gridTemplateColumns: `repeat(${activity.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${activity.rows}, minmax(0, 1fr))` }}
      >
        {cells.map((cell) => {
          const key = `${cell.row}-${cell.col}`;
          const isCorrect = progress.correctCellKeys.has(key);
          return (
            <span
              key={key}
              className={`crossword-artwork-preview-cell ${isCorrect ? "is-correct" : ""}`}
              style={{ gridRow: cell.row + 1, gridColumn: cell.col + 1 }}
            >
              {values[key] || ""}
            </span>
          );
        })}
      </div>
      <span className="crossword-page-progress">✿ {progress.correctCount}/{progress.totalCount} CORRETAS</span>
    </div>
  );
}

function CrosswordArtworkViewer({ page, activity, zoom, values, setValues }: {
  page: MagazinePage;
  activity: CrosswordInteraction;
  zoom: number;
  values: Record<string, string>;
  setValues: (updater: SetStateAction<Record<string, string>>) => void;
}) {
  const [writingDirection, setWritingDirection] = useState<"across" | "down">("across");
  const [activeEntryIndex, setActiveEntryIndex] = useState(0);
  const cells = useMemo(() => getArtworkCrosswordCells(activity), [activity]);
  const cellKeys = useMemo(() => new Set(cells.map((cell) => `${cell.row}-${cell.col}`)), [cells]);
  const progress = useMemo(() => getCrosswordProgress(activity, values), [activity, values]);
  const filledCount = cells.filter((cell) => Boolean(values[`${cell.row}-${cell.col}`])).length;

  function entryIndexAt(row: number, col: number, preferred = writingDirection) {
    const candidates = activity.entries
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => {
        const length = entry.length || normalizeAnswer(entry.answer || "").length;
        return Array.from({ length }, (_, offset) => ({
          row: entry.row + (entry.direction === "down" ? offset : 0),
          col: entry.col + (entry.direction === "across" ? offset : 0)
        })).some((cell) => cell.row === row && cell.col === col);
      });
    return candidates.find(({ entry }) => entry.direction === preferred)?.index ?? candidates[0]?.index ?? -1;
  }

  function focusCell(row: number, col: number) {
    if (!cellKeys.has(`${row}-${col}`)) return;
    const index = entryIndexAt(row, col);
    if (index >= 0) {
      setActiveEntryIndex(index);
      setWritingDirection(activity.entries[index].direction);
    }
    window.requestAnimationFrame(() => {
      document.querySelector<HTMLInputElement>(`[data-crossword-cell="${row}-${col}"]`)?.focus();
    });
  }

  function handleCellChange(row: number, col: number, rawValue: string) {
    const letter = normalizeAnswer(rawValue).slice(-1);
    setValues((previous) => ({ ...previous, [`${row}-${col}`]: letter }));
    if (!letter) return;

    const entryIndex = entryIndexAt(row, col);
    if (entryIndex < 0) return;
    const entry = activity.entries[entryIndex];
    setActiveEntryIndex(entryIndex);
    setWritingDirection(entry.direction);
    const length = entry.length || normalizeAnswer(entry.answer || "").length;
    const offset = entry.direction === "down" ? row - entry.row : col - entry.col;
    if (offset < length - 1) {
      const nextRow = entry.row + (entry.direction === "down" ? offset + 1 : 0);
      const nextCol = entry.col + (entry.direction === "across" ? offset + 1 : 0);
      focusCell(nextRow, nextCol);
    }
  }

  function handleCellKeyDown(event: ReactKeyboardEvent<HTMLInputElement>, row: number, col: number) {
    // Captura letras/números antes do input maxlength=1. Isso força a
    // substituição da letra atual, inclusive nas casas compartilhadas por
    // uma palavra horizontal e outra vertical.
    const typedCharacter = normalizeAnswer(event.key);
    if (event.key.length === 1 && typedCharacter.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      handleCellChange(row, col, typedCharacter);
      return;
    }

    const moves: Record<string, [number, number]> = {
      ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0]
    };
    if (moves[event.key]) {
      event.preventDefault();
      const [rowDelta, colDelta] = moves[event.key];
      focusCell(row + rowDelta, col + colDelta);
      return;
    }
    if (event.key === "Backspace" && !values[`${row}-${col}`]) {
      event.preventDefault();
      const entry = activity.entries[activeEntryIndex];
      if (!entry) return;
      const previousRow = row + (entry.direction === "down" ? -1 : 0);
      const previousCol = col + (entry.direction === "across" ? -1 : 0);
      if (cellKeys.has(`${previousRow}-${previousCol}`)) {
        setValues((previous) => ({ ...previous, [`${previousRow}-${previousCol}`]: "" }));
        focusCell(previousRow, previousCol);
      }
    }
  }

  function reset() {
    setValues({});
    setActiveEntryIndex(0);
    setWritingDirection("across");
  }

  const stageWidth = `${zoom * 100}%`;
  return (
    <div className="crossword-artwork-view">
      <div className="crossword-artwork-scroll">
        <div className="crossword-artwork-stage" style={{ width: stageWidth, maxWidth: zoom === 1 ? "620px" : "none" }}>
          <img src={page.src} alt={page.alt} draggable="false" />
          <CrosswordArtworkClueStrikes activity={activity} correctEntries={progress.correctEntryIndexes} />
          <div className="crossword-artwork-input-grid" style={{ gridTemplateColumns: `repeat(${activity.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${activity.rows}, minmax(0, 1fr))` }}>
            {cells.map((cell) => {
              const cellKey = `${cell.row}-${cell.col}`;
              const activeEntry = activity.entries[activeEntryIndex];
              const activeLength = activeEntry ? (activeEntry.length || normalizeAnswer(activeEntry.answer || "").length) : 0;
              const isOnActiveEntry = Boolean(activeEntry && Array.from({ length: activeLength }, (_, offset) => ({
                row: activeEntry.row + (activeEntry.direction === "down" ? offset : 0),
                col: activeEntry.col + (activeEntry.direction === "across" ? offset : 0)
              })).some((position) => position.row === cell.row && position.col === cell.col));
              const isCorrectCell = progress.correctCellKeys.has(cellKey);
              return (
                <input
                  key={cellKey}
                  data-crossword-cell={cellKey}
                  className={`crossword-artwork-cell ${isOnActiveEntry ? "on-active-entry" : ""} ${isCorrectCell ? "is-correct" : ""}`}
                  style={{ gridRow: cell.row + 1, gridColumn: cell.col + 1 }}
                  aria-label={`Casa da linha ${cell.row + 1}, coluna ${cell.col + 1}`}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  inputMode="text"
                  maxLength={1}
                  value={values[cellKey] || ""}
                  onFocus={(event) => {
                    // Seleciona a letra existente para que a próxima entrada
                    // do teclado ou do celular a substitua sem exigir Delete.
                    event.currentTarget.select();
                    const index = entryIndexAt(cell.row, cell.col);
                    if (index >= 0) {
                      setActiveEntryIndex(index);
                      setWritingDirection(activity.entries[index].direction);
                    }
                  }}
                  onClick={(event) => event.currentTarget.select()}
                  onChange={(event) => handleCellChange(cell.row, cell.col, event.target.value)}
                  onKeyDown={(event) => handleCellKeyDown(event, cell.row, cell.col)}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="crossword-artwork-tools">
        <p>✦ {filledCount} de {cells.length} casas preenchidas</p>
        <p className="crossword-correct-count">✿ {progress.correctCount} de {progress.totalCount} respostas corretas</p>
        <div className="crossword-artwork-tool-buttons">
          <button className={writingDirection === "across" ? "selected" : ""} onClick={() => setWritingDirection("across")}>↔ LINHAS</button>
          <button className={writingDirection === "down" ? "selected" : ""} onClick={() => setWritingDirection("down")}>↕ COLUNAS</button>
          <button className="artwork-reset" onClick={reset}>LIMPAR RESPOSTAS ↻</button>
        </div>
        {!progress.isComplete && progress.configuredCount < progress.totalCount && (
          <small className="crossword-config-warning">{progress.totalCount - progress.configuredCount} gabarito(s) precisam de revisão no arquivo magazine.ts.</small>
        )}
        {progress.isComplete && <strong className="crossword-artwork-success">✿ VOCÊ COMPLETOU AS PALAVRAS CRUZADAS! ✿</strong>}
      </div>
    </div>
  );
}

export default function App() {
  const pageFlipRef = useRef<Book>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" && window.matchMedia("(max-width: 700px)").matches);
  const [showIndex, setShowIndex] = useState(false);
  const [notice, setNotice] = useState("");
  const [expandedPageId, setExpandedPageId] = useState<string | null>(null);
  const [expandedZoom, setExpandedZoom] = useState(1);
  const [crosswordValuesByPage, setCrosswordValuesByPage] = useState<Record<string, Record<string, string>>>(() => {
    const initial: Record<string, Record<string, string>> = {};
    pages.forEach((page) => {
      if (page.interaction?.type !== "crossword" || page.interaction.layout !== "artwork") return;
      try {
        const saved = window.localStorage.getItem(`podretro-crossword-${page.id}`);
        initial[page.id] = saved ? JSON.parse(saved) as Record<string, string> : {};
      } catch {
        initial[page.id] = {};
      }
    });
    return initial;
  });
  const [quizArtworkAnswersByPage, setQuizArtworkAnswersByPage] = useState<Record<string, Record<string, string>>>(() => {
    const initial: Record<string, Record<string, string>> = {};
    pages.forEach((page) => {
      if (page.interaction?.type !== "quiz-artwork") return;
      try {
        const saved = window.localStorage.getItem(`podretro-quiz-artwork-clean-${page.id}`);
        initial[page.id] = saved ? JSON.parse(saved) as Record<string, string> : {};
      } catch {
        initial[page.id] = {};
      }
    });
    return initial;
  });

  useEffect(() => {
    pages.forEach((page) => {
      if (page.interaction?.type !== "quiz-artwork") return;
      try {
        window.localStorage.setItem(`podretro-quiz-artwork-clean-${page.id}`, JSON.stringify(quizArtworkAnswersByPage[page.id] || {}));
      } catch {
        // O quiz continua funcionando mesmo se o armazenamento local estiver indisponível.
      }
    });
  }, [quizArtworkAnswersByPage]);

  function updateQuizArtworkAnswer(pageId: string, questionId: string, choiceId: string) {
    setQuizArtworkAnswersByPage((previous) => ({
      ...previous,
      [pageId]: { ...(previous[pageId] || {}), [questionId]: choiceId }
    }));
  }

  function resetQuizArtworkAnswers(pageId: string) {
    setQuizArtworkAnswersByPage((previous) => ({
      ...previous,
      [pageId]: {}
    }));
  }

  useEffect(() => {
    pages.forEach((page) => {
      if (page.interaction?.type !== "crossword" || page.interaction.layout !== "artwork") return;
      try {
        window.localStorage.setItem(`podretro-crossword-${page.id}`, JSON.stringify(crosswordValuesByPage[page.id] || {}));
      } catch {
        // A revista continua funcionando mesmo se o armazenamento local estiver indisponível.
      }
    });
  }, [crosswordValuesByPage]);

  function updateCrosswordValues(pageId: string, updater: SetStateAction<Record<string, string>>) {
    setCrosswordValuesByPage((previous) => {
      const current = previous[pageId] || {};
      const next = typeof updater === "function" ? updater(current) : updater;
      return { ...previous, [pageId]: next };
    });
  }

  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const update = () => setIsMobile(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const total = pages.length;
  const expandedPage = pages.find((page) => page.id === expandedPageId) || null;
  const isCoverClosed = currentPage === 0;
  const isBackCover = currentPage === total - 1;
  const lastInnerPageIndex = Math.max(0, total - 2);
  const firstLabelPage = currentPage + 1;
  const lastLabelPage = Math.min(currentPage + 1, lastInnerPageIndex) + 1;
  const pageLabel = isMobile
    ? `${currentPage + 1} / ${total}`
    : isCoverClosed
      ? "CAPA"
      : isBackCover
        ? "CONTRACAPA"
        : lastLabelPage > firstLabelPage
          ? `${firstLabelPage}–${lastLabelPage} / ${total}`
          : `${firstLabelPage} / ${total}`;

  function next() {
    void pageFlipRef.current?.flipNext();
  }

  function previous() {
    void pageFlipRef.current?.flipPrev();
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowIndex(false);
        setExpandedPageId(null);
      }
      // A virada da revista fica exclusiva dos botões de navegação.
      // As setas do teclado não acionam mais o flipbook.
      if (expandedPageId || showIndex) return;
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expandedPageId, showIndex]);

  function handleHotspot(hotspot: { href?: string; message?: string; label: string }) {
    if (hotspot.href) window.open(hotspot.href, "_blank", "noopener,noreferrer");
    else setNotice(hotspot.message || hotspot.label);
  }

  function openPage(page: MagazinePage) {
    setExpandedPageId(page.id);
    setExpandedZoom(1);
  }

  function selectIndexPage(index: number) {
    setCurrentPage(index);
    setShowIndex(false);
  }

  return (
    <main className="site-shell">
      <div className="ticker" aria-label="Destaques da edição"><div className="ticker-track">
        <span>★ POD LOBERS APRESENTA</span><b>✿</b><span>EDIÇÃO ESPECIAL</span><b>★</b><span>JÃO: MEMÓRIAS PÓSTUMAS</span><b>✿</b><span>FEITO PARA FÃS</span><b>★</b>
        <span>★ POD LOBERS APRESENTA</span><b>✿</b><span>EDIÇÃO ESPECIAL</span><b>★</b><span>JÃO: MEMÓRIAS PÓSTUMAS</span><b>✿</b><span>FEITO PARA FÃS</span><b>★</b>
        <span>★ POD LOBERS APRESENTA</span><b>✿</b><span>EDIÇÃO ESPECIAL</span><b>★</b><span>JÃO: MEMÓRIAS PÓSTUMAS</span><b>✿</b><span>FEITO PARA FÃS</span><b>★</b>
        <span>★ POD LOBERS APRESENTA</span><b>✿</b><span>EDIÇÃO ESPECIAL</span><b>★</b><span>JÃO: MEMÓRIAS PÓSTUMAS</span><b>✿</b><span>FEITO PARA FÃS</span><b>★</b>
        <span>★ POD LOBERS APRESENTA</span><b>✿</b><span>EDIÇÃO ESPECIAL</span><b>★</b><span>JÃO: MEMÓRIAS PÓSTUMAS</span><b>✿</b><span>FEITO PARA FÃS</span><b>★</b>
        <span>★ POD LOBERS APRESENTA</span><b>✿</b><span>EDIÇÃO ESPECIAL</span><b>★</b><span>JÃO: MEMÓRIAS PÓSTUMAS</span><b>✿</b><span>FEITO PARA FÃS</span><b>★</b>
        <span>★ POD LOBERS APRESENTA</span><b>✿</b><span>EDIÇÃO ESPECIAL</span><b>★</b><span>JÃO: MEMÓRIAS PÓSTUMAS</span><b>✿</b><span>FEITO PARA FÃS</span><b>★</b>
        <span>★ POD LOBERS APRESENTA</span><b>✿</b><span>EDIÇÃO ESPECIAL</span><b>★</b><span>JÃO: MEMÓRIAS PÓSTUMAS</span><b>✿</b><span>FEITO PARA FÃS</span><b>★</b>
      </div></div>
    
      <section className="intro" id="top">
        <div className="intro-sticker sticker-left" aria-hidden="true">✿</div><div className="intro-sticker sticker-right" aria-hidden="true">★</div>
        <p className="eyebrow"><span>✦</span> POD LOBERS APRESENTA <span>✦</span></p>
        <h1> <span className="brand-pod">Pod</span><span className="brand-retro">Retrô</span><span className="title-bang">!</span></h1>
        <div className="intro-caption"><span>✧</span> ESPECIAL JÃO • MEMÓRIAS PÓSTUMAS <span>✧</span></div>
      </section>
      <div className="reader-heading"><span className="reader-label"><button className="index-button" onClick={() => setShowIndex(true)}>ÍNDICE <span>☰</span></button></span><span className="reader-sparkle">✦ ✿ ✦</span></div>
      <section
        className={`reader ${isMobile ? "reader-mobile" : "reader-desktop"}`}
        aria-label="Leitor da revista"
        onPointerDownCapture={(event) => {
          // Impede que o OpenPageFlip receba o início de qualquer gesto
          // feito sobre uma página. Assim, ele não pode virar a folha por
          // clique ou arrasto; a virada fica reservada aos botões externos.
          if ((event.target as HTMLElement).closest(".podretro-flipbook")) {
            event.stopPropagation();
            event.nativeEvent.stopImmediatePropagation();
          }
        }}
        onPointerUpCapture={(event) => {
          // Também bloqueia a fase final de um gesto dentro do livro.
          if ((event.target as HTMLElement).closest(".podretro-flipbook")) {
            event.stopPropagation();
            event.nativeEvent.stopImmediatePropagation();
          }
        }}
      >
        <button className="side-arrow left" onClick={previous} disabled={currentPage === 0} aria-label="Página anterior">‹</button>
        <FlipBook
          ref={pageFlipRef}
          className="podretro-flipbook"
          width={430}
          height={608}
          minWidth={220}
          maxWidth={450}
          size="stretch"
          layout={isMobile ? "single" : "spread"}
          cover
          page={currentPage}
          onFlip={(event) => setCurrentPage(event.page)}
          // A virada 3D é acionada exclusivamente por flipNext/flipPrev
          // nos botões laterais. Clique, arrasto, swipe e hover ficam desligados.
          flipDuration={850}
          shadows
          shadowOpacity={0.42}
          drag={false}
          swipe={false}
          hover={false}
          autoSize
        >
          {pages.map((page, index) => {
            const isCoverPage = index === 0 || index === pages.length - 1;
            return (
              <Page
                key={page.id}
                density={isCoverPage ? "hard" : "soft"}
                className={`podretro-flip-page ${isCoverPage ? "podretro-cover-page" : ""}`}
              >
                <article
                  className="podretro-page-art"
                  role="button"
                  tabIndex={0}
                  aria-label={`Ampliar ${page.title || page.alt}`}
                  onClick={(event) => {
                    const target = event.target as HTMLElement;
                    // Hotspots e controles internos mantêm sua própria ação.
                    if (target.closest("[data-opf-no-flip], button, a, input, textarea, select")) {
                      event.stopPropagation();
                      return;
                    }

                    // Qualquer clique na folha abre a ampliação, inclusive nas bordas.
                    // A propagação é interrompida para não chegar ao controlador do livro.
                    event.preventDefault();
                    event.stopPropagation();
                    openPage(page);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openPage(page);
                    }
                  }}
                >
                  <img
                    src={page.src}
                    alt={page.alt}
                    draggable="false"
                    onError={(event) => {
                      (event.currentTarget as HTMLImageElement).style.display = "none";
                      event.currentTarget.parentElement?.querySelector(".image-fallback")?.classList.add("visible");
                    }}
                  />
                  {page.interaction?.type === "crossword" && page.interaction.layout === "artwork" && (
                    <CrosswordArtworkPreview
                      activity={page.interaction}
                      values={crosswordValuesByPage[page.id] || {}}
                    />
                  )}
                  {page.interaction?.type === "quiz-artwork" && (
                    <QuizArtworkPreview
                      activity={page.interaction}
                      answers={quizArtworkAnswersByPage[page.id] || {}}
                      onSelect={(questionId, choiceId) => updateQuizArtworkAnswer(page.id, questionId, choiceId)}
                    />
                  )}
                  <div className="image-fallback">
                    <span className="fallback-flower">✿</span>
                    <span className="fallback-logo">PodRetrô</span>
                    <strong>SUA PÁGINA ENTRA AQUI!</strong>
                    <small>{page.src}</small>
                    <span className="fallback-note">cole sua arte em public/magazine/</span>
                  </div>
                  <span className="page-expand-hint">⤢ AMPLIAR</span>
                  {page.interaction && <span className="page-interactive-hint">✦ INTERATIVA</span>}
                  {page.hotspots?.map((hotspot, hotspotIndex) => (
                    <button
                      key={hotspotIndex}
                      type="button"
                      data-opf-no-flip
                      className="hotspot"
                      style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%`, width: `${hotspot.width}%`, height: `${hotspot.height}%` }}
                      aria-label={hotspot.label}
                      title={hotspot.label}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleHotspot(hotspot);
                      }}
                    />
                  ))}
                </article>
              </Page>
            );
          })}
        </FlipBook>
        <button className="side-arrow right" onClick={next} disabled={isBackCover} aria-label="Próxima página">›</button>
      </section>
      <nav className="reader-controls" aria-label="Controles da revista">
        <button className="control-button previous-control" onClick={previous} disabled={currentPage === 0}><span>←</span> ANTERIOR</button>
        <button className="page-count" onClick={() => setShowIndex(true)} aria-label="Abrir índice"><span>✿</span> {pageLabel} <span>✿</span></button>
        <button className="control-button next-control" onClick={next} disabled={isBackCover}>PRÓXIMA <span>→</span></button>
      </nav>
      <div className="bottom-doodle" aria-hidden="true"><span>★</span><span>✿</span><span>♥</span><span>✦</span><span>✿</span><span>★</span></div>
      <footer className="footer"><span>© POD LOBERS</span><span>PODRETRÔ</span><span>SITE FEITO POR TSAULO ✦</span></footer>

      {showIndex && <div className="modal-backdrop" role="presentation" onClick={() => setShowIndex(false)}><section className="index-modal" role="dialog" aria-modal="true" aria-labelledby="index-title" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={() => setShowIndex(false)} aria-label="Fechar índice">×</button><p className="eyebrow"><span>✦</span> EXPLORE A EDIÇÃO <span>✦</span></p><h2 id="index-title">Índice<span>!</span></h2><p className="index-subtitle">ESCOLHA SUA PRÓXIMA PARADA ✿</p>
        <div className="index-list">{pages.map((page, index) => <button key={page.id} onClick={() => selectIndexPage(index)}><span>{String(index + 1).padStart(2, "0")}</span><strong>{page.title || page.alt}{page.interaction ? " ✦ INTERATIVA" : ""}</strong><i>↗</i></button>)}</div><div className="index-footer">PODRETRÔ • EDIÇÃO DE COLECIONADOR</div>
      </section></div>}

      {expandedPage && <div className="expand-backdrop" role="presentation" onClick={() => setExpandedPageId(null)}>
        <section className="expanded-view" role="dialog" aria-modal="true" aria-label={`Visualização ampliada: ${expandedPage.title || expandedPage.alt}`} onClick={(event) => event.stopPropagation()}>
          <header className="expanded-toolbar"><div><span>✦ PÁGINA AMPLIADA</span><strong>{expandedPage.title || expandedPage.alt}</strong></div>
            <div className="expanded-actions"><button onClick={() => setExpandedZoom((value) => Math.max(1, +(value - .25).toFixed(2)))} aria-label="Diminuir zoom">−</button><span>{Math.round(expandedZoom * 100)}%</span><button onClick={() => setExpandedZoom((value) => Math.min(2.5, +(value + .25).toFixed(2)))} aria-label="Aumentar zoom">+</button><button className="expanded-close" onClick={() => setExpandedPageId(null)} aria-label="Fechar visualização">×</button></div>
          </header>
          {expandedPage.interaction?.type === "quiz-artwork" ? (
            <div className="expanded-body expanded-body-artwork">
              <QuizArtworkViewer
                key={expandedPage.id}
                page={expandedPage}
                activity={expandedPage.interaction}
                zoom={expandedZoom}
                answers={quizArtworkAnswersByPage[expandedPage.id] || {}}
                onSelect={(questionId, choiceId) => updateQuizArtworkAnswer(expandedPage.id, questionId, choiceId)}
                onReset={() => resetQuizArtworkAnswers(expandedPage.id)}
              />
            </div>
          ) : expandedPage.interaction?.type === "crossword" && expandedPage.interaction.layout === "artwork" ? (
            <div className="expanded-body expanded-body-artwork">
              <CrosswordArtworkViewer
                key={expandedPage.id}
                page={expandedPage}
                activity={expandedPage.interaction}
                zoom={expandedZoom}
                values={crosswordValuesByPage[expandedPage.id] || {}}
                setValues={(updater) => updateCrosswordValues(expandedPage.id, updater)}
              />
            </div>
          ) : (
            <div className="expanded-body"><div className="expanded-image-wrap"><img src={expandedPage.src} alt={expandedPage.alt} style={{ transform: `scale(${expandedZoom})` }} /> </div>
              {expandedPage.interaction ? <InteractiveActivity key={expandedPage.id} page={expandedPage} onClose={() => setExpandedPageId(null)} /> : <p className="expanded-note">✿ Você está vendo esta página em tamanho ampliado.</p>}
            </div>
          )}
        </section>
      </div>}
      {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Fechar aviso">×</button></div>}
    </main>
  );
}
