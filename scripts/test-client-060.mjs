import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let captured = null;
const sandbox = { window: { __ModuleLoader__: { load(config) { captured = config; } } } };
vm.runInNewContext(fs.readFileSync(path.join(root, 'packages/teaching/client.js'), 'utf8'), sandbox, { filename: 'teaching/client.js' });
assert.ok(captured && typeof captured.factory === 'function', 'teaching client module must load');
const react = { createElement() { return null; }, useState() {}, useEffect() {}, useLayoutEffect() {}, useMemo() {}, useRef() {}, useCallback() {} };
const client = captured.factory((id) => id === 'react' ? react : { MarkdownText() { return null; } });
const T = client.__test;
assert.ok(T && typeof T.quizStoreKey === 'function' && typeof T.quizContentHash === 'function' && typeof T.imageRoomFor === 'function', 'teaching client must expose pure behavior helpers');
assert.equal(T.MAX_Q_IMAGES, 8, 'per-question image limit');
assert.equal(T.MAX_FORM_IMAGES, 12, 'whole-form image limit');

// New quiz cards with the same session/title/count but different content must not inherit old answers or submitted state.
const qA = [{ id: 'q1', type: 'single', question: '1+1=?', options: ['1', '2'], answer: 'B', explanation: '', steps: [], source: '', points: 1 }];
const qText = [{ ...qA[0], question: '2+2=?' }];
const qOptions = [{ ...qA[0], options: ['2', '3'] }];
const qSame = JSON.parse(JSON.stringify(qA));
const keyA = T.quizStoreKey('s1', '随堂小测', qA);
const keyText = T.quizStoreKey('s1', '随堂小测', qText);
const keyOptions = T.quizStoreKey('s1', '随堂小测', qOptions);
const keySame = T.quizStoreKey('s1', '随堂小测', qSame);
assert.notEqual(keyA, keyText, 'changed question text must get a new store key');
assert.notEqual(keyA, keyOptions, 'changed options must get a new store key');
assert.equal(keyA, keySame, 'identical question content must keep the same store key');
assert.ok(keyA.startsWith('dsh-teaching:quiz:v3:s1:随堂小测:1:'), 'quiz store key must carry the content hash: ' + keyA);
const keyNextMessage = T.quizStoreKey('s1', '随堂小测', qA, 'assistant-node-2');
const keySameMessage = T.quizStoreKey('s1', '随堂小测', qSame, 'assistant-node-2');
assert.notEqual(keyA, keyNextMessage, 'a reissued identical quiz in another chat node must get a fresh store key');
assert.equal(keyNextMessage, keySameMessage, 'the same chat node must keep its own answers after remount');
assert.notEqual(T.quizContentHash(qA), T.quizContentHash(qText), 'content hash must change with content');

// Whole-form image limit accounts for images already attached and for pending reservations.
const imgs = (n) => Array.from({ length: n }, (_, i) => ({ id: 'i' + i }));
let room = T.imageRoomFor({ q1: imgs(5), q2: imgs(4) }, {}, 'q1');
assert.equal(room.room, 3, '9 attached images leave 3 for the whole form');
assert.equal(room.roomQ, 3, '5 images on q1 leave 3 for that question');
assert.equal(room.roomAll, 3, 'whole-form room must be 3');
room = T.imageRoomFor({ q1: imgs(5), q2: imgs(4) }, { q1: 2 }, 'q1');
assert.equal(room.room, 1, 'pending reservations must count against both limits');
assert.equal(room.roomQ, 1, 'pending reservation on the same question counts');
assert.equal(room.roomAll, 1, 'pending reservations count against the whole form');
room = T.imageRoomFor({ q1: imgs(8), q3: imgs(2) }, { q2: 2 }, 'q1');
assert.equal(room.room, 0, 'a question that already has 8 images accepts none even when form room remains');
assert.equal(room.roomQ, 0, 'question room must be 0');
assert.equal(room.roomAll, 0, '10 attached + 2 reserved fill the whole form');
room = T.imageRoomFor({ q1: imgs(8) }, {}, 'q2');
assert.equal(room.room, 4, 'q2 can use the remaining whole-form capacity');
assert.equal(room.roomQ, 8, 'q2 question room starts at 8');
assert.equal(room.roomAll, 4, 'whole-form room must be 4');
room = T.imageRoomFor({}, { q2: 12 }, 'q1');
assert.equal(room.room, 0, 'reservations from other questions count against the whole form');
console.log('TEACHING_CLIENT_060_OK quizStoreKey imageRoomFor');
