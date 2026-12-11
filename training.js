export const pieces = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
export const moveKey = move => move.from + move.to + (move.promotion || '');
export const moveInput = key => ({ from: key.slice(0, 2), to: key.slice(2, 4), promotion: key[4] || 'q' });

export function readLine(Chess, fen, keys) {
  const board = new Chess(fen);
  const moves = [];
  for (const key of keys) {
    try {
      moves.push(board.move(moveInput(key)));
    } catch {
      break;
    }
  }
  return moves;
}

export function explainMove(played, reply, before, after, loss) {
  if (after.isCheckmate()) return { theme: 'Checkmate', reason: 'This move ends the game in checkmate.' };
  if (before.isCheck() && loss < 50) {
    return { theme: 'King safety', reason: 'You answered the check without giving up a clearly stronger engine position.' };
  }
  if (loss >= 50 && reply) {
    if (reply.san.endsWith('#')) {
      return { theme: 'King safety', reason: `Black has immediate mate with ${reply.san}.` };
    }
    if (reply.captured) {
      const square = reply.isEnPassant() ? reply.to[0] + reply.from[1] : reply.to;
      return { theme: 'Captures and recaptures', reason: `${reply.san} takes your ${pieces[reply.captured]} on ${square}. Check what you can take back before committing.` };
    }
    if (reply.san.includes('+')) {
      return { theme: 'King safety', reason: `Black can give check with ${reply.san}, forcing you to respond.` };
    }
  }
  if (played.san === 'O-O' || played.san === 'O-O-O') {
    return { theme: 'King safety', reason: 'Castling moves your king away from the centre and brings your rook into play.' };
  }
  if (loss < 50 && played.captured) {
    return { theme: 'Captures and recaptures', reason: `You captured a ${pieces[played.captured]} and stayed close to the engine’s preferred continuation.` };
  }
  return {
    theme: 'Candidate comparison',
    reason: loss >= 50
      ? 'Compare the two lines move by move. Look for the first check, capture or change in piece activity.'
      : 'This move kept the position close to the engine’s preferred continuation.'
  };
}

export const curriculum = [
  { id: 'escape-check', level: 'guided', theme: 'King safety', fen: 'k3r3/8/8/6b1/8/8/3r4/4K3 w - - 0 1',
    answers: ['e1f1'], prompt: 'White is in check. Find the only safe king move.',
    hint: 'The rooks cover the e-file and the second rank. A bishop protects the rook on d2.',
    explanation: 'Kf1 gets off the e-file and stays outside the second rook’s reach. Kxd2 is illegal because the bishop protects d2.' },
  { id: 'capture-queen', level: 'guided', theme: 'Captures and recaptures', fen: '4k3/8/8/4q3/8/8/8/4R1K1 w - - 0 1',
    answers: ['e1e5'], prompt: 'Which black piece can you take for free?',
    hint: 'Trace the rook’s path up the e-file.',
    explanation: 'Rxe5 wins the queen. Black’s king is too far away to recapture.' },
  { id: 'back-rank', level: 'club', theme: 'Checkmate', fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    answers: ['e1e8'], prompt: 'Find mate in one.',
    hint: 'Black’s own pawns block the king’s escape squares.',
    explanation: 'Re8# controls the back rank while the pawns block every escape.' },
  { id: 'royal-fork', level: 'club', theme: 'Candidate comparison', fen: '4k3/8/q7/3N4/8/8/8/4K3 w - - 0 1',
    answers: ['d5c7'], prompt: 'Find a knight move that checks the king and attacks the queen.',
    hint: 'Look for a square two files from the queen and two files from the king.',
    explanation: 'Nc7+ attacks e8 and a6. Black must answer the check before moving the queen.' },
  { id: 'interpose', level: 'guided', theme: 'King safety', fen: 'k3r3/8/8/8/8/8/8/1B2K3 w - - 0 1',
    answers: ['b1e4'], prompt: 'White is in check. Use the bishop to block the rook’s line.',
    hint: 'The bishop moves diagonally from b1 toward the e-file.',
    explanation: 'Be4 interposes a piece on the e-file. In a full game, compare this with moving the king: Black can capture the blocking bishop here.' },
  { id: 'knight-mate', level: 'club', theme: 'Checkmate', fen: '6rk/6pp/8/4N3/8/8/8/4K3 w - - 0 1',
    answers: ['e5f7'], prompt: 'Find the knight move that delivers a smothered mate.',
    hint: 'A knight’s check cannot be blocked. Black’s own pieces cover the king’s exits.',
    explanation: 'Nf7# checks h8. Black has no escape square and cannot take the knight.' },
  { id: 'underpromotion', level: 'independent', theme: 'Candidate comparison', fen: '8/2P1k3/8/1K6/8/8/8/8 w - - 0 1',
    answers: ['c7c8n'], prompt: 'Promote with check. Choose the piece carefully.',
    hint: 'A knight attacks a square a file away and two ranks away, or vice versa.',
    explanation: 'c8=N+ attacks e7. A queen, rook or bishop on c8 would leave the king out of check.' },
  { id: 'queen-mate', level: 'independent', theme: 'Checkmate', fen: '7k/8/6K1/5Q2/8/8/8/8 w - - 0 1',
    answers: ['f5f8', 'f5c8'], prompt: 'Find a forced finish. Deliver mate in one.',
    hint: 'Use the queen to cover the back rank or the h-file while your king cuts off g7 and h7.',
    explanation: 'The queen checks from a safe square and the king on g6 closes the lower escape squares.' }
];

export function schedule(previous, { correct, assisted }, now = Date.now()) {
  const streak = correct && !assisted ? (previous?.streak || 0) + 1 : 0;
  const days = streak ? [1, 3, 7, 14, 30][Math.min(4, streak - 1)] : 0;
  return {
    attempts: (previous?.attempts || 0) + 1,
    independent: (previous?.independent || 0) + Number(correct && !assisted),
    streak,
    last: now,
    due: now + (days ? days * 86400000 : 600000)
  };
}
