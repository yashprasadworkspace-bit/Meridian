'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Cpu,
  Diamond,
  Flame,
  Gamepad2,
  Moon,
  RotateCcw,
  Send,
  Sparkles,
  Trophy,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import type { GameId, GameResultPayload } from '@/src/lib/meridian-data';

interface GamesArcadeProps {
  activeGame: GameId;
  onSelectGame: (game: GameId) => void;
  onClose: () => void;
  onShareResult: (result: GameResultPayload) => void;
  roomName: string;
}

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

type Cell = 'X' | 'O' | null;

function detectWinner(board: Cell[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every(Boolean)) return { winner: 'draw', line: [] };
  return { winner: null, line: [] };
}

function pickBotMove(board: Cell[]): number {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
  if (empty.length === 0) return -1;

  // Win if possible
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'O';
    if (detectWinner(copy).winner === 'O') return idx;
  }
  // Block player win
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'X';
    if (detectWinner(copy).winner === 'X') return idx;
  }
  // Center, then corners, then random
  if (board[4] === null) return 4;
  const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
  if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];
  return empty[Math.floor(Math.random() * empty.length)];
}

const MEMORY_PAIRS = [
  { key: 'sparkles', color: 'text-indigo-300', icon: Sparkles },
  { key: 'flame', color: 'text-cyan-300', icon: Flame },
  { key: 'diamond', color: 'text-violet-300', icon: Diamond },
  { key: 'moon', color: 'text-sky-300', icon: Moon },
  { key: 'compass', color: 'text-emerald-300', icon: Compass },
  { key: 'waves', color: 'text-indigo-200', icon: Waves },
  { key: 'wind', color: 'text-cyan-200', icon: Wind },
  { key: 'cpu', color: 'text-purple-300', icon: Cpu },
];

interface MemoryCard {
  id: string;
  pairKey: string;
  color: string;
  icon: React.ComponentType<{ className?: string }>;
}

function buildShuffledDeck(): MemoryCard[] {
  const doubled = MEMORY_PAIRS.flatMap((pair) => [
    { id: `${pair.key}-a`, pairKey: pair.key, color: pair.color, icon: pair.icon },
    { id: `${pair.key}-b`, pairKey: pair.key, color: pair.color, icon: pair.icon },
  ]);
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GamesArcade({
  activeGame,
  onSelectGame,
  onClose,
  onShareResult,
  roomName,
}: GamesArcadeProps) {
  // Tic-Tac-Toe state
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [isXTurn, setIsXTurn] = useState(true);
  const [vsBot, setVsBot] = useState(true);
  const [scores, setScores] = useState({ X: 0, O: 0, draws: 0 });
  const [countedMatch, setCountedMatch] = useState(false);

  // Memory Match state
  const [deck, setDeck] = useState<MemoryCard[]>(() => buildShuffledDeck());
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedKeys, setMatchedKeys] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [timerStarted, setTimerStarted] = useState(false);

  const [sharedFlash, setSharedFlash] = useState(false);

  const tttResult = useMemo(() => detectWinner(board), [board]);
  const memoryComplete = matchedKeys.length === MEMORY_PAIRS.length;

  // Score accounting for Tic-Tac-Toe
  useEffect(() => {
    if (!tttResult.winner || countedMatch) return;
    setCountedMatch(true);
    setScores((prev) => {
      if (tttResult.winner === 'X') return { ...prev, X: prev.X + 1 };
      if (tttResult.winner === 'O') return { ...prev, O: prev.O + 1 };
      return { ...prev, draws: prev.draws + 1 };
    });
  }, [tttResult.winner, countedMatch]);

  // Bot move
  useEffect(() => {
    if (!vsBot || isXTurn || tttResult.winner) return;
    const timeout = window.setTimeout(() => {
      const move = pickBotMove(board);
      if (move === -1) return;
      setBoard((prev) => {
        const next = [...prev];
        next[move] = 'O';
        return next;
      });
      setIsXTurn(true);
    }, 340);
    return () => window.clearTimeout(timeout);
  }, [vsBot, isXTurn, board, tttResult.winner]);

  // Memory timer
  useEffect(() => {
    if (!timerStarted || memoryComplete || activeGame !== 'memory') return;
    const interval = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerStarted, memoryComplete, activeGame]);

  // Check flipped pair in Memory Match
  useEffect(() => {
    if (flippedIds.length !== 2) return;
    const [firstId, secondId] = flippedIds;
    const first = deck.find((c) => c.id === firstId);
    const second = deck.find((c) => c.id === secondId);
    if (!first || !second) return;

    if (first.pairKey === second.pairKey) {
      const timer = window.setTimeout(() => {
        setMatchedKeys((prev) =>
          prev.includes(first.pairKey) ? prev : [...prev, first.pairKey]
        );
        setFlippedIds([]);
      }, 280);
      return () => window.clearTimeout(timer);
    }

    const timer = window.setTimeout(() => {
      setFlippedIds([]);
    }, 760);
    return () => window.clearTimeout(timer);
  }, [flippedIds, deck]);

  const handleCellClick = (index: number) => {
    if (board[index] || tttResult.winner) return;
    if (vsBot && !isXTurn) return;
    const mark: Cell = isXTurn ? 'X' : 'O';
    setBoard((prev) => {
      const next = [...prev];
      next[index] = mark;
      return next;
    });
    setIsXTurn((prev) => !prev);
  };

  const resetTicTacToe = () => {
    setBoard(Array(9).fill(null));
    setIsXTurn(true);
    setCountedMatch(false);
    setSharedFlash(false);
  };

  const handleMemoryFlip = (card: MemoryCard) => {
    if (
      flippedIds.length === 2 ||
      flippedIds.includes(card.id) ||
      matchedKeys.includes(card.pairKey)
    ) {
      return;
    }
    if (!timerStarted) setTimerStarted(true);
    const nextFlipped = [...flippedIds, card.id];
    setFlippedIds(nextFlipped);
    if (nextFlipped.length === 2) {
      setMoves((prev) => prev + 1);
    }
  };

  const resetMemory = () => {
    setDeck(buildShuffledDeck());
    setFlippedIds([]);
    setMatchedKeys([]);
    setMoves(0);
    setElapsed(0);
    setTimerStarted(false);
    setSharedFlash(false);
  };

  const handleShare = () => {
    if (activeGame === 'tictactoe') {
      const status =
        tttResult.winner === 'X'
          ? 'Player X won the match'
          : tttResult.winner === 'O'
            ? vsBot
              ? 'Meridian Bot won the round'
              : 'Player O won the match'
            : tttResult.winner === 'draw'
              ? 'Ended in a sharp draw'
              : `Live match in progress`;
      onShareResult({
        gameId: 'tictactoe',
        title: 'Tic-Tac-Toe · Match Result',
        summary: status,
        metric: `X ${scores.X} · ${scores.draws} D · O ${scores.O}`,
      });
    } else {
      onShareResult({
        gameId: 'memory',
        title: memoryComplete ? 'Memory Match · Completed' : 'Memory Match · Run Update',
        summary: memoryComplete
          ? 'Cleared all 8 dark-glass pairs'
          : `Matched ${matchedKeys.length} of ${MEMORY_PAIRS.length} pairs`,
        metric: `${moves} moves · ${formatTimer(elapsed)}`,
      });
    }
    setSharedFlash(true);
    window.setTimeout(() => setSharedFlash(false), 1800);
  };

  return (
    <aside
      aria-label="Meridian Games Arcade"
      className="mrdn-drawer-in mrdn-gpu relative z-20 flex h-full w-full shrink-0 flex-col overflow-hidden rounded-none border-0 bg-[#09090e]/96 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] backdrop-blur-md sm:rounded-[22px] sm:border sm:border-white/[0.07] sm:border-t-white/[0.12] sm:bg-[#09090e]/92 xl:w-[372px]"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/[0.07] px-5 pb-3 pt-[calc(0.875rem+env(safe-area-inset-top))] sm:h-16 sm:py-0">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/80">
            <Gamepad2 className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-[14.5px] font-semibold tracking-tight text-white/95">
              Arcade
            </h2>
            <p className="font-mono text-[10px] text-white/40">Side-by-side play</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Arcade"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-white/60 transition hover:bg-white/[0.08] hover:text-white/95 active:scale-[0.94]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Game Selector Tabs */}
      <div className="shrink-0 px-5 pt-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-black/35 p-1">
          <button
            type="button"
            onClick={() => {
              onSelectGame('tictactoe');
              setSharedFlash(false);
            }}
            className={`h-8 rounded-lg text-[12.5px] font-medium transition ${
              activeGame === 'tictactoe'
                ? 'bg-gradient-to-r from-white/[0.14] to-indigo-400/[0.16] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Tic-Tac-Toe
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectGame('memory');
              setSharedFlash(false);
            }}
            className={`h-8 rounded-lg text-[12.5px] font-medium transition ${
              activeGame === 'memory'
                ? 'bg-gradient-to-r from-white/[0.14] to-cyan-400/[0.16] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Memory Match
          </button>
        </div>
      </div>

      {/* Active Game Body */}
      <div className="meridian-scroll flex-1 overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 sm:py-4">
        {activeGame === 'tictactoe' ? (
          <div className="mrdn-room-enter flex flex-col gap-4">
            {/* Score strip */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/[0.08] px-3 py-2 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-indigo-300">
                  X You
                </p>
                <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white">
                  {scores.X}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400">
                  Draws
                </p>
                <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-zinc-200">
                  {scores.draws}
                </p>
              </div>
              <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/[0.08] px-3 py-2 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-cyan-300">
                  O {vsBot ? 'Bot' : 'P2'}
                </p>
                <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white">
                  {scores.O}
                </p>
              </div>
            </div>

            {/* Opponent toggle + status */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-black/30 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setVsBot(true);
                    resetTicTacToe();
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    vsBot ? 'bg-white/[0.12] text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  vs Bot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVsBot(false);
                    resetTicTacToe();
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    !vsBot ? 'bg-white/[0.12] text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Pass &amp; Play
                </button>
              </div>

              <span className="font-mono text-[11px] text-zinc-300">
                {tttResult.winner === 'X'
                  ? 'X wins!'
                  : tttResult.winner === 'O'
                    ? 'O wins!'
                    : tttResult.winner === 'draw'
                      ? 'Draw'
                      : isXTurn
                        ? 'Turn: X'
                        : 'Turn: O'}
              </span>
            </div>

            {/* 3x3 Neon Obsidian Grid */}
            <div className="grid aspect-square w-full grid-cols-3 gap-2.5 rounded-2xl border border-white/[0.08] bg-black/35 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              {board.map((cell, idx) => {
                const isWinCell = tttResult.line.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleCellClick(idx)}
                    aria-label={`Cell ${idx + 1}${cell ? `, ${cell}` : ''}`}
                      className={`flex items-center justify-center rounded-xl border text-3xl font-semibold tracking-tight transition duration-200 active:scale-[0.94] ${
                      isWinCell
                        ? 'border-white/[0.24] bg-white/[0.1]'
                        : 'border-white/[0.07] bg-white/[0.025] hover:border-white/[0.14] hover:bg-white/[0.06]'
                    }`}
                  >
                    {cell === 'X' && (
                      <span className="mrdn-reaction-pop text-white/95">
                        X
                      </span>
                    )}
                    {cell === 'O' && (
                      <span className="mrdn-reaction-pop text-white/60">
                        O
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetTicTacToe}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.05] text-xs font-medium text-zinc-100 transition hover:bg-white/[0.11] active:scale-[0.97]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Rematch
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 active:scale-[0.97]"
              >
                <Send className="h-3.5 w-3.5" />
                {sharedFlash ? 'Shared!' : `Post to ${roomName.split(' ')[0]}`}
              </button>
            </div>
          </div>
        ) : (
          <div className="mrdn-room-enter flex flex-col gap-4">
            {/* Memory metrics */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">
                  Moves
                </p>
                <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white/95">
                  {moves}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">
                  Time
                </p>
                <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white/95">
                  {formatTimer(elapsed)}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">
                  Pairs
                </p>
                <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white/95">
                  {matchedKeys.length}/{MEMORY_PAIRS.length}
                </p>
              </div>
            </div>

            {memoryComplete && (
              <div className="mrdn-preview-in flex items-center gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-2.5 text-emerald-100">
                <Trophy className="h-4 w-4 shrink-0 text-emerald-300" />
                <p className="text-xs font-medium">
                  Cleared in <span className="font-mono">{moves}</span> moves ({formatTimer(elapsed)}).
                </p>
              </div>
            )}

            {/* 4x4 3D flip card grid */}
            <div className="grid aspect-square w-full grid-cols-4 gap-2 rounded-2xl border border-white/[0.08] bg-black/35 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              {deck.map((card) => {
                const isFlipped =
                  flippedIds.includes(card.id) || matchedKeys.includes(card.pairKey);
                const isMatched = matchedKeys.includes(card.pairKey);
                const Icon = card.icon;

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handleMemoryFlip(card)}
                    aria-label={isFlipped ? card.pairKey : 'Hidden card'}
                    className="mrdn-flip-scene relative h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 rounded-xl"
                  >
                    <div className={`mrdn-flip-card h-full w-full ${isFlipped ? 'is-flipped' : ''}`}>
                      {/* Front (hidden face) */}
                      <div className="mrdn-flip-face flex items-center justify-center rounded-xl border border-white/[0.07] border-t-white/[0.12] bg-[#111117] transition hover:border-white/[0.16]">
                        <span className="h-1.5 w-1.5 rounded-full bg-white/15" />
                      </div>
                      {/* Back (revealed icon face) */}
                      <div
                        className={`mrdn-flip-face mrdn-flip-back flex items-center justify-center rounded-xl border transition ${
                          isMatched
                            ? 'border-emerald-500/30 bg-emerald-500/[0.08]'
                            : 'border-white/[0.14] border-t-white/[0.2] bg-white/[0.08]'
                        }`}
                      >
                        <Icon className={`h-5 w-5 ${isMatched ? 'text-emerald-300' : 'text-white/90'}`} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetMemory}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.05] text-xs font-medium text-zinc-100 transition hover:bg-white/[0.11] active:scale-[0.97]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Shuffle
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 active:scale-[0.97]"
              >
                <Send className="h-3.5 w-3.5" />
                {sharedFlash ? 'Shared!' : `Post Score`}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
