import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChessMove,
  createInitialChessGame,
  getAllLegalMoves,
  getLegalMovesForSquare,
  pickEasyBotMove,
  undoChessMove,
} from './chess';

test('initial position has 20 legal moves for white', () => {
  const game = createInitialChessGame();
  const moves = getAllLegalMoves(game);
  assert.equal(moves.length, 20);
  assert.equal(game.turn, 'w');
  assert.equal(game.status, 'playing');
});

test('pawn advances two squares and enables en passant capture', () => {
  let game = createInitialChessGame();
  // 1. e4
  game = applyChessMove(game, { from: { row: 6, col: 4 }, to: { row: 4, col: 4 } });
  // 1... a6
  game = applyChessMove(game, { from: { row: 1, col: 0 }, to: { row: 2, col: 0 } });
  // 2. e5
  game = applyChessMove(game, { from: { row: 4, col: 4 }, to: { row: 3, col: 4 } });
  // 2... d5
  game = applyChessMove(game, { from: { row: 1, col: 3 }, to: { row: 3, col: 3 } });

  const pawnMoves = getLegalMovesForSquare(game, { row: 3, col: 4 });
  const ep = pawnMoves.find((m) => m.isEnPassant);
  assert.ok(ep, 'expected en passant move');

  game = applyChessMove(game, ep);
  assert.equal(game.board[3][3], null);
  assert.equal(game.capturedByWhite.length, 1);
  assert.equal(game.capturedByWhite[0], 'p');
});

test('detects fool’s mate checkmate and supports undo', () => {
  let game = createInitialChessGame();
  game = applyChessMove(game, { from: { row: 6, col: 5 }, to: { row: 5, col: 5 } }); // f3
  game = applyChessMove(game, { from: { row: 1, col: 4 }, to: { row: 3, col: 4 } }); // e5
  game = applyChessMove(game, { from: { row: 6, col: 6 }, to: { row: 4, col: 6 } }); // g4
  game = applyChessMove(game, { from: { row: 0, col: 3 }, to: { row: 4, col: 7 } }); // Qh4#

  assert.equal(game.status, 'checkmate');
  assert.equal(game.winner, 'b');

  const undone = undoChessMove(game, 1);
  assert.equal(undone.status, 'playing');
  assert.equal(undone.turn, 'b');
  assert.equal(undone.winner, null);
});

test('easy bot picks a legal move', () => {
  let game = createInitialChessGame();
  game = applyChessMove(game, { from: { row: 6, col: 4 }, to: { row: 4, col: 4 } });
  const botMove = pickEasyBotMove(game);
  assert.ok(botMove, 'bot should return a legal move');
  const next = applyChessMove(game, botMove);
  assert.equal(next.turn, 'w');
});
