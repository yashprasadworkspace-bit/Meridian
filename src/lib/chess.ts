export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}

export type ChessSquare = ChessPiece | null;
export type ChessBoardState = ChessSquare[][]; // [row 0..7 (rank 8..1)][col 0..7 (file a..h)]

export interface ChessPos {
  row: number;
  col: number;
}

export interface ChessMove {
  from: ChessPos;
  to: ChessPos;
  promotion?: ChessPieceType;
  isCastle?: 'kingside' | 'queenside';
  isEnPassant?: boolean;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessGameSnapshot {
  board: ChessBoardState;
  turn: ChessColor;
  castling: CastlingRights;
  enPassantTarget: ChessPos | null;
  capturedByWhite: ChessPieceType[];
  capturedByBlack: ChessPieceType[];
  lastMove: { from: ChessPos; to: ChessPos } | null;
}

export interface ChessGameState extends ChessGameSnapshot {
  history: ChessGameSnapshot[];
  status: 'playing' | 'check' | 'checkmate' | 'stalemate';
  winner: ChessColor | null;
}

export const CHESS_PIECE_GLYPHS: Record<ChessColor, Record<ChessPieceType, string>> = {
  w: {
    k: '♔',
    q: '♕',
    r: '♖',
    b: '♗',
    n: '♘',
    p: '♙',
  },
  b: {
    k: '♚',
    q: '♛',
    r: '♜',
    b: '♝',
    n: '♞',
    p: '♟',
  },
};

export const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

function cloneBoard(board: ChessBoardState): ChessBoardState {
  return board.map((row) => row.map((sq) => (sq ? { ...sq } : null)));
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function opposite(color: ChessColor): ChessColor {
  return color === 'w' ? 'b' : 'w';
}

export function createInitialBoard(): ChessBoardState {
  const back: ChessPieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: ChessBoardState = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null)
  );
  for (let col = 0; col < 8; col++) {
    board[0][col] = { color: 'b', type: back[col] };
    board[1][col] = { color: 'b', type: 'p' };
    board[6][col] = { color: 'w', type: 'p' };
    board[7][col] = { color: 'w', type: back[col] };
  }
  return board;
}

export function createInitialChessGame(): ChessGameState {
  return {
    board: createInitialBoard(),
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassantTarget: null,
    capturedByWhite: [],
    capturedByBlack: [],
    lastMove: null,
    history: [],
    status: 'playing',
    winner: null,
  };
}

export function findKing(board: ChessBoardState, color: ChessColor): ChessPos | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (sq && sq.color === color && sq.type === 'k') return { row: r, col: c };
    }
  }
  return null;
}

export function isSquareAttacked(
  board: ChessBoardState,
  target: ChessPos,
  byColor: ChessColor
): boolean {
  const { row, col } = target;

  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1; // row where attacking pawn would sit
  const pawnRow = row + pawnDir;
  if (inBounds(pawnRow, col - 1)) {
    const p = board[pawnRow][col - 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }
  if (inBounds(pawnRow, col + 1)) {
    const p = board[pawnRow][col + 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = row + dr;
    const nc = col + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonal sliders (rook, queen)
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let nr = row + dr;
    let nc = col + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Diagonal sliders (bishop, queen)
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let nr = row + dr;
    let nc = col + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function isInCheck(board: ChessBoardState, color: ChessColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king, opposite(color));
}

function getPseudoLegalMovesForSquare(
  state: Pick<ChessGameSnapshot, 'board' | 'castling' | 'enPassantTarget'>,
  from: ChessPos
): ChessMove[] {
  const { board, castling, enPassantTarget } = state;
  const piece = board[from.row][from.col];
  if (!piece) return [];

  const moves: ChessMove[] = [];
  const { row, col } = from;
  const enemy = opposite(piece.color);

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const promoRow = piece.color === 'w' ? 0 : 7;

    const r1 = row + dir;
    if (inBounds(r1, col) && !board[r1][col]) {
      moves.push({
        from,
        to: { row: r1, col },
        promotion: r1 === promoRow ? 'q' : undefined,
      });
      const r2 = row + dir * 2;
      if (row === startRow && inBounds(r2, col) && !board[r2][col]) {
        moves.push({ from, to: { row: r2, col } });
      }
    }

    for (const dc of [-1, 1]) {
      const nc = col + dc;
      if (!inBounds(r1, nc)) continue;
      const target = board[r1][nc];
      if (target && target.color === enemy) {
        moves.push({
          from,
          to: { row: r1, col: nc },
          promotion: r1 === promoRow ? 'q' : undefined,
        });
      } else if (
        enPassantTarget &&
        enPassantTarget.row === r1 &&
        enPassantTarget.col === nc
      ) {
        moves.push({ from, to: { row: r1, col: nc }, isEnPassant: true });
      }
    }
    return moves;
  }

  if (piece.type === 'n') {
    const offsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of offsets) {
      const nr = row + dr;
      const nc = col + dc;
      if (!inBounds(nr, nc)) continue;
      const sq = board[nr][nc];
      if (!sq || sq.color === enemy) moves.push({ from, to: { row: nr, col: nc } });
    }
    return moves;
  }

  if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
    const dirs: [number, number][] = [];
    if (piece.type === 'b' || piece.type === 'q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (piece.type === 'r' || piece.type === 'q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    for (const [dr, dc] of dirs) {
      let nr = row + dr;
      let nc = col + dc;
      while (inBounds(nr, nc)) {
        const sq = board[nr][nc];
        if (!sq) {
          moves.push({ from, to: { row: nr, col: nc } });
        } else {
          if (sq.color === enemy) moves.push({ from, to: { row: nr, col: nc } });
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
    return moves;
  }

  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (!inBounds(nr, nc)) continue;
      const sq = board[nr][nc];
      if (!sq || sq.color === enemy) moves.push({ from, to: { row: nr, col: nc } });
    }
  }

  // Castling
  const homeRow = piece.color === 'w' ? 7 : 0;
  if (row === homeRow && col === 4 && !isSquareAttacked(board, from, enemy)) {
    const canK = piece.color === 'w' ? castling.wK : castling.bK;
    const canQ = piece.color === 'w' ? castling.wQ : castling.bQ;

    if (
      canK &&
      !board[homeRow][5] &&
      !board[homeRow][6] &&
      board[homeRow][7]?.type === 'r' &&
      board[homeRow][7]?.color === piece.color &&
      !isSquareAttacked(board, { row: homeRow, col: 5 }, enemy) &&
      !isSquareAttacked(board, { row: homeRow, col: 6 }, enemy)
    ) {
      moves.push({ from, to: { row: homeRow, col: 6 }, isCastle: 'kingside' });
    }

    if (
      canQ &&
      !board[homeRow][3] &&
      !board[homeRow][2] &&
      !board[homeRow][1] &&
      board[homeRow][0]?.type === 'r' &&
      board[homeRow][0]?.color === piece.color &&
      !isSquareAttacked(board, { row: homeRow, col: 3 }, enemy) &&
      !isSquareAttacked(board, { row: homeRow, col: 2 }, enemy)
    ) {
      moves.push({ from, to: { row: homeRow, col: 2 }, isCastle: 'queenside' });
    }
  }

  return moves;
}

function applyMoveToBoard(board: ChessBoardState, move: ChessMove): ChessPiece | null {
  const piece = board[move.from.row][move.from.col];
  if (!piece) return null;

  let captured: ChessPiece | null = board[move.to.row][move.to.col];

  if (move.isEnPassant) {
    captured = board[move.from.row][move.to.col];
    board[move.from.row][move.to.col] = null;
  }

  board[move.from.row][move.from.col] = null;
  board[move.to.row][move.to.col] = move.promotion
    ? { color: piece.color, type: move.promotion }
    : piece;

  if (move.isCastle === 'kingside') {
    const r = move.from.row;
    board[r][5] = board[r][7];
    board[r][7] = null;
  } else if (move.isCastle === 'queenside') {
    const r = move.from.row;
    board[r][3] = board[r][0];
    board[r][0] = null;
  }

  return captured;
}

export function getLegalMovesForSquare(state: ChessGameState, from: ChessPos): ChessMove[] {
  const piece = state.board[from.row][from.col];
  if (!piece || piece.color !== state.turn) return [];
  const pseudo = getPseudoLegalMovesForSquare(state, from);
  return pseudo.filter((move) => {
    const copy = cloneBoard(state.board);
    applyMoveToBoard(copy, move);
    return !isInCheck(copy, piece.color);
  });
}

export function getAllLegalMoves(state: ChessGameState): ChessMove[] {
  const all: ChessMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = state.board[r][c];
      if (sq && sq.color === state.turn) {
        all.push(...getLegalMovesForSquare(state, { row: r, col: c }));
      }
    }
  }
  return all;
}

function makeSnapshot(state: ChessGameState): ChessGameSnapshot {
  return {
    board: cloneBoard(state.board),
    turn: state.turn,
    castling: { ...state.castling },
    enPassantTarget: state.enPassantTarget ? { ...state.enPassantTarget } : null,
    capturedByWhite: [...state.capturedByWhite],
    capturedByBlack: [...state.capturedByBlack],
    lastMove: state.lastMove
      ? { from: { ...state.lastMove.from }, to: { ...state.lastMove.to } }
      : null,
  };
}

function computeStatus(state: ChessGameState): Pick<ChessGameState, 'status' | 'winner'> {
  const legal = getAllLegalMoves(state);
  const check = isInCheck(state.board, state.turn);
  if (legal.length === 0) {
    if (check) return { status: 'checkmate', winner: opposite(state.turn) };
    return { status: 'stalemate', winner: null };
  }
  return { status: check ? 'check' : 'playing', winner: null };
}

export function applyChessMove(state: ChessGameState, move: ChessMove): ChessGameState {
  const nextBoard = cloneBoard(state.board);
  const piece = nextBoard[move.from.row][move.from.col];
  if (!piece || piece.color !== state.turn) return state;

  const captured = applyMoveToBoard(nextBoard, move);
  const nextCastling: CastlingRights = { ...state.castling };

  if (piece.type === 'k') {
    if (piece.color === 'w') {
      nextCastling.wK = false;
      nextCastling.wQ = false;
    } else {
      nextCastling.bK = false;
      nextCastling.bQ = false;
    }
  }
  if (piece.type === 'r') {
    if (move.from.row === 7 && move.from.col === 0) nextCastling.wQ = false;
    if (move.from.row === 7 && move.from.col === 7) nextCastling.wK = false;
    if (move.from.row === 0 && move.from.col === 0) nextCastling.bQ = false;
    if (move.from.row === 0 && move.from.col === 7) nextCastling.bK = false;
  }
  if (captured?.type === 'r') {
    if (move.to.row === 7 && move.to.col === 0) nextCastling.wQ = false;
    if (move.to.row === 7 && move.to.col === 7) nextCastling.wK = false;
    if (move.to.row === 0 && move.to.col === 0) nextCastling.bQ = false;
    if (move.to.row === 0 && move.to.col === 7) nextCastling.bK = false;
  }

  let nextEnPassant: ChessPos | null = null;
  if (piece.type === 'p' && Math.abs(move.to.row - move.from.row) === 2) {
    nextEnPassant = {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  }

  const capturedByWhite = [...state.capturedByWhite];
  const capturedByBlack = [...state.capturedByBlack];
  if (captured) {
    if (piece.color === 'w') capturedByWhite.push(captured.type);
    else capturedByBlack.push(captured.type);
  }

  const nextState: ChessGameState = {
    board: nextBoard,
    turn: opposite(state.turn),
    castling: nextCastling,
    enPassantTarget: nextEnPassant,
    capturedByWhite,
    capturedByBlack,
    lastMove: { from: move.from, to: move.to },
    history: [...state.history, makeSnapshot(state)],
    status: 'playing',
    winner: null,
  };

  const { status, winner } = computeStatus(nextState);
  nextState.status = status;
  nextState.winner = winner;
  return nextState;
}

export function undoChessMove(state: ChessGameState, steps = 1): ChessGameState {
  if (state.history.length === 0) return state;
  const count = Math.min(steps, state.history.length);
  const targetIdx = state.history.length - count;
  const snapshot = state.history[targetIdx];
  const restored: ChessGameState = {
    ...snapshot,
    board: cloneBoard(snapshot.board),
    castling: { ...snapshot.castling },
    enPassantTarget: snapshot.enPassantTarget ? { ...snapshot.enPassantTarget } : null,
    capturedByWhite: [...snapshot.capturedByWhite],
    capturedByBlack: [...snapshot.capturedByBlack],
    lastMove: snapshot.lastMove
      ? { from: { ...snapshot.lastMove.from }, to: { ...snapshot.lastMove.to } }
      : null,
    history: state.history.slice(0, targetIdx),
    status: 'playing',
    winner: null,
  };
  const { status, winner } = computeStatus(restored);
  restored.status = status;
  restored.winner = winner;
  return restored;
}

/** Easy bot: picks high-value captures/checks when available, otherwise a solid random legal move. */
export function pickEasyBotMove(state: ChessGameState): ChessMove | null {
  const legal = getAllLegalMoves(state);
  if (legal.length === 0) return null;

  let bestScore = -Infinity;
  let candidates: ChessMove[] = [];

  for (const move of legal) {
    let score = Math.random() * 0.9;
    const target = state.board[move.to.row][move.to.col];
    if (target) score += PIECE_VALUES[target.type] * 2.2;
    if (move.isEnPassant) score += 2.0;
    if (move.promotion) score += 8;

    const after = applyChessMove(state, move);
    if (after.status === 'checkmate') score += 1000;
    else if (after.status === 'check') score += 1.4;

    if (score > bestScore + 0.05) {
      bestScore = score;
      candidates = [move];
    } else if (Math.abs(score - bestScore) <= 0.05) {
      candidates.push(move);
    }
  }

  return candidates[Math.floor(Math.random() * candidates.length)] ?? legal[0];
}
