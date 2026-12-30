'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, RotateCcw, Undo2, Users } from 'lucide-react';
import {
  applyChessMove,
  CHESS_PIECE_GLYPHS,
  createInitialChessGame,
  findKing,
  getLegalMovesForSquare,
  pickEasyBotMove,
  undoChessMove,
  type ChessGameState,
  type ChessMove,
  type ChessPos,
} from '@/src/lib/chess';

type ChessMode = 'bot' | 'local';

interface ChessBoardProps {
  onGameEnd?: (outcome: 'win' | 'lose' | 'draw') => void;
  onShareResult?: (result: { title: string; summary: string; metric: string }) => void;
}

export function ChessBoard({ onGameEnd, onShareResult }: ChessBoardProps) {
  const [mode, setMode] = useState<ChessMode>('bot');
  const [game, setGame] = useState<ChessGameState>(() => createInitialChessGame());
  const [selected, setSelected] = useState<ChessPos | null>(null);
  const [botThinking, setBotThinking] = useState(false);
  const reportedRef = useRef(false);

  const legalMovesForSelected = useMemo<ChessMove[]>(() => {
    if (!selected) return [];
    return getLegalMovesForSquare(game, selected);
  }, [game, selected]);

  const kingInCheckPos = useMemo<ChessPos | null>(() => {
    if (game.status !== 'check' && game.status !== 'checkmate') return null;
    return findKing(game.board, game.turn);
  }, [game.board, game.status, game.turn]);

  // Report game result once per match so the Right Panel Scores tab updates immediately
  useEffect(() => {
    if (reportedRef.current) return;
    if (game.status === 'checkmate') {
      reportedRef.current = true;
      onGameEnd?.(game.winner === 'w' ? 'win' : 'lose');
    } else if (game.status === 'stalemate') {
      reportedRef.current = true;
      onGameEnd?.('draw');
    }
  }, [game.status, game.winner, onGameEnd]);

  // Trigger Easy Bot move when playing vs Bot and it's Black's turn
  useEffect(() => {
    if (
      mode !== 'bot' ||
      game.turn !== 'b' ||
      game.status === 'checkmate' ||
      game.status === 'stalemate'
    ) {
      setBotThinking(false);
      return;
    }

    setBotThinking(true);
    const timer = window.setTimeout(() => {
      const botMove = pickEasyBotMove(game);
      if (botMove) {
        setGame((prev) => applyChessMove(prev, botMove));
      }
      setSelected(null);
      setBotThinking(false);
    }, 360);

    return () => window.clearTimeout(timer);
  }, [game, mode]);

  const handleSquareClick = (row: number, col: number) => {
    if (botThinking || game.status === 'checkmate' || game.status === 'stalemate') return;
    if (mode === 'bot' && game.turn === 'b') return;

    const matchingMove = legalMovesForSelected.find(
      (m) => m.to.row === row && m.to.col === col
    );
    if (matchingMove) {
      setGame((prev) => applyChessMove(prev, matchingMove));
      setSelected(null);
      return;
    }

    const piece = game.board[row][col];
    if (piece && piece.color === game.turn) {
      if (selected && selected.row === row && selected.col === col) {
        setSelected(null);
      } else {
        setSelected({ row, col });
      }
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (game.history.length === 0 || botThinking) return;
    const steps = mode === 'bot' && game.turn === 'w' && game.history.length >= 2 ? 2 : 1;
    setGame((prev) => undoChessMove(prev, steps));
    setSelected(null);
    reportedRef.current = false;
  };

  const handleReset = () => {
    setGame(createInitialChessGame());
    setSelected(null);
    setBotThinking(false);
    reportedRef.current = false;
  };

  const statusLabel =
    game.status === 'checkmate'
      ? game.winner === 'w'
        ? 'Checkmate · White wins!'
        : 'Checkmate · Black wins!'
      : game.status === 'stalemate'
        ? 'Stalemate · Draw'
        : botThinking
          ? 'Bot thinking...'
          : game.status === 'check'
            ? game.turn === 'w'
              ? 'Check · White to move'
              : 'Check · Black to move'
            : game.turn === 'w'
              ? 'White to move'
              : 'Black to move';

  return (
    <div className="space-y-2.5">
      {/* Mode toggle + turn pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] p-0.5 dark:border-white/[0.10] dark:bg-[#1B1E23]">
          <button
            type="button"
            onClick={() => {
              setMode('bot');
              handleReset();
            }}
            className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
              mode === 'bot'
                ? 'bg-[#161e2f] text-white shadow-sm dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
            }`}
          >
            <Bot className="h-3 w-3 shrink-0" />
            <span>Bot (Easy)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('local');
              handleReset();
            }}
            className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
              mode === 'local'
                ? 'bg-[#161e2f] text-white shadow-sm dark:bg-[#B6B0A4] dark:text-[#1B1E23]'
                : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4] dark:hover:text-[#F2F0EC]'
            }`}
          >
            <Users className="h-3 w-3 shrink-0" />
            <span>Pass &amp; Play</span>
          </button>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
            game.status === 'checkmate' || game.status === 'check'
              ? 'border-[#b51a2b]/35 bg-[#b51a2b]/12 text-[#b51a2b] dark:border-[#F43F5E]/40 dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]'
              : 'border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#161e2f] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC]'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              game.turn === 'w'
                ? 'border border-[#161e2f]/30 bg-white dark:border-white/40'
                : 'bg-[#161e2f] dark:border dark:border-[#B6B0A4]/50 dark:bg-[#1B1E23]'
            }`}
          />
          {statusLabel}
        </span>
      </div>

      {/* Captured by Black (white pieces) */}
      <div className="flex min-h-[20px] items-center justify-between gap-2 px-1 text-[11px] text-[#384358] dark:text-[#B6B0A4]">
        <span className="truncate font-mono text-[13px] tracking-tight">
          {game.capturedByBlack.length > 0
            ? game.capturedByBlack.map((p, i) => (
                <span key={i}>{CHESS_PIECE_GLYPHS.w[p]}</span>
              ))
            : ' '}
        </span>
        <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider opacity-70">
          Black
        </span>
      </div>

      {/* Responsive 8x8 Theme-Matched Board */}
      <div className="mx-auto aspect-square w-full max-w-[336px] overflow-hidden rounded-2xl border border-[#161e2f]/15 shadow-[0_12px_32px_rgba(22,30,47,0.16)] dark:border-white/[0.12] dark:shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
        <div className="grid h-full w-full grid-cols-8 grid-rows-8">
          {game.board.map((rowArr, row) =>
            rowArr.map((piece, col) => {
              const isLightSq = (row + col) % 2 === 0;
              const isSelected = selected?.row === row && selected?.col === col;
              const moveToHere = legalMovesForSelected.find(
                (m) => m.to.row === row && m.to.col === col
              );
              const isLastFrom =
                game.lastMove?.from.row === row && game.lastMove?.from.col === col;
              const isLastTo =
                game.lastMove?.to.row === row && game.lastMove?.to.col === col;
              const isCheckSq =
                kingInCheckPos?.row === row && kingInCheckPos?.col === col;

              const sqBase = isLightSq
                ? 'bg-[#EAE6DF] dark:bg-[#2B343B]'
                : 'bg-[#384358]/35 dark:bg-[#525E66]';

              return (
                <button
                  key={`${row}-${col}`}
                  type="button"
                  onClick={() => handleSquareClick(row, col)}
                  aria-label={`${String.fromCharCode(97 + col)}${8 - row}${
                    piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''
                  }`}
                  className={`relative flex items-center justify-center select-none transition-[filter,box-shadow] duration-100 focus:outline-none ${sqBase} ${
                    isSelected
                      ? 'ring-2 ring-inset ring-[#059669] dark:ring-[#10B981]'
                      : isCheckSq
                        ? 'ring-2 ring-inset ring-[#E11D48]'
                        : isLastFrom || isLastTo
                          ? 'ring-1 ring-inset ring-[#FFA586]/65 dark:ring-[#B6B0A4]/50'
                          : 'hover:brightness-105'
                  }`}
                >
                  {/* Valid destination dot / capture ring */}
                  {moveToHere && !piece && (
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full bg-[#10B981]/75 shadow-sm"
                    />
                  )}
                  {moveToHere && piece && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0.5 rounded-full ring-2 ring-[#10B981]"
                    />
                  )}

                  {/* Piece glyph */}
                  {piece && (
                    <span
                      className={`relative z-10 text-[clamp(1.25rem,5.2vw,1.9rem)] leading-none ${
                        piece.color === 'w'
                          ? 'text-white drop-shadow-[0_1px_2px_rgba(22,30,47,0.85)] dark:text-[#F2F0EC] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]'
                          : 'text-[#161E2F] drop-shadow-[0_1px_1px_rgba(255,255,255,0.35)] dark:text-[#1B1E23] dark:drop-shadow-[0_0_2px_rgba(242,240,236,0.55)]'
                      }`}
                    >
                      {CHESS_PIECE_GLYPHS[piece.color][piece.type]}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Captured by White (black pieces) */}
      <div className="flex min-h-[20px] items-center justify-between gap-2 px-1 text-[11px] text-[#384358] dark:text-[#B6B0A4]">
        <span className="truncate font-mono text-[13px] tracking-tight">
          {game.capturedByWhite.length > 0
            ? game.capturedByWhite.map((p, i) => (
                <span key={i}>{CHESS_PIECE_GLYPHS.b[p]}</span>
              ))
            : ' '}
        </span>
        <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider opacity-70">
          White
        </span>
      </div>

      {/* Controls: Undo, Reset Board, Share */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={game.history.length === 0 || botThinking}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] px-3 text-[11.5px] font-medium text-[#161e2f] transition-[transform,background-color] hover:bg-[#161e2f]/[0.12] active:scale-[0.96] disabled:opacity-40 dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
          >
            <Undo2 className="h-3 w-3" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] px-3 text-[11.5px] font-medium text-[#161e2f] transition-[transform,background-color] hover:bg-[#161e2f]/[0.12] active:scale-[0.96] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Board</span>
          </button>
        </div>

        {onShareResult && (
          <button
            type="button"
            onClick={() =>
              onShareResult({
                title: 'Chess',
                summary:
                  game.status === 'checkmate'
                    ? `${game.winner === 'w' ? 'White' : 'Black'} won by checkmate`
                    : game.status === 'stalemate'
                      ? 'Stalemate draw'
                      : `${game.turn === 'w' ? 'White' : 'Black'} to move`,
                metric: `${game.history.length} plies`,
              })
            }
            className="mrdn-light-sweep h-8 shrink-0 rounded-full bg-[#161e2f] px-3 text-[11.5px] font-semibold text-white transition-transform active:scale-[0.96] dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
          >
            Share
          </button>
        )}
      </div>
    </div>
  );
}
