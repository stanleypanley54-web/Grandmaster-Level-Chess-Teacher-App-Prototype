import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { curriculum, moveKey, readLine, schedule } from './training.js';

test('all practice solutions are legal and mate exercises accept every mate', () => {
  for (const exercise of curriculum) {
    const position = new Chess(exercise.fen);
    const moves = position.moves({ verbose: true });
    for (const answer of exercise.answers) {
      assert.equal(readLine(Chess, exercise.fen, [answer]).length, 1, exercise.id);
    }
    if (exercise.theme === 'Checkmate') {
      const mates = moves.filter(move => move.san.endsWith('#')).map(moveKey);
      assert.deepEqual([...exercise.answers].sort(), mates.sort(), exercise.id);
    }
    if (exercise.id === 'escape-check') {
      assert.deepEqual(moves.map(moveKey), exercise.answers);
    }
  }
});

test('spacing rewards independent recall and shortens review after help', () => {
  const now = 1000;
  const first = schedule(undefined, { correct: true, assisted: false }, now);
  const second = schedule(first, { correct: true, assisted: false }, now);
  const assisted = schedule(second, { correct: true, assisted: true }, now);
  assert.ok(second.due > first.due);
  assert.ok(assisted.due < first.due);
  assert.equal(assisted.streak, 0);
  assert.equal(assisted.independent, 2);
  assert.equal(assisted.attempts, 3);
});
