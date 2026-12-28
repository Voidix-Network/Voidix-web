import assert from 'node:assert/strict';
import test from 'node:test';
import { scrambleFrame } from '../src/scripts/scramble.ts';

test('打散、还原两段都从左至右缓出，短句每字用时 25ms', () => {
  const frame = (elapsed) => scrambleFrame('公平至上', '下一代', elapsed);
  assert.equal(frame(0), '公平至上');
  assert.match(frame(50), /^[a-z]{3}上$/);
  assert.match(frame(100), /^[a-z]{3}$/);
  assert.match(frame(125), /^下一[a-z]$/);
  assert.equal(frame(200), '下一代');
});

test('长句切换不超过 700ms，切换到短句不残留字符', () => {
  const long = '传承 VBPIXEL 和 EternalStar';
  assert.match(scrambleFrame('服务器', long, 350), new RegExp('^[a-z]{' + long.length + '}$'));
  assert.equal(scrambleFrame('服务器', long, 700), long);
  assert.equal(scrambleFrame(long, '服务器', 700), '服务器');
});
