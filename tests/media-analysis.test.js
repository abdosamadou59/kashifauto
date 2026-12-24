import test from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO_TYPES, IMAGE_TYPES, MAX_AUDIO_BYTES, MAX_IMAGE_BYTES, normalizeAudioType, validAudioSignature } from '../server/media-analysis.js';

test('media uploads accept only the documented MIME types and declared sizes', () => {
  assert.deepEqual([...IMAGE_TYPES].sort(), ['image/jpeg', 'image/png', 'image/webp'].sort());
  assert.ok(AUDIO_TYPES.has('audio/webm'));
  assert.ok(AUDIO_TYPES.has('audio/mp4'));
  assert.equal(MAX_IMAGE_BYTES, 8 * 1024 * 1024);
  assert.equal(MAX_AUDIO_BYTES, 20 * 1024 * 1024);
  assert.equal(normalizeAudioType('audio/webm;codecs=opus'), 'audio/webm');
  assert.equal(normalizeAudioType('audio/x-wav'), 'audio/wav');
});

test('audio content signatures must agree with the declared MIME type', () => {
  const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, ...Array(12).fill(0)]);
  const wav = Buffer.from('RIFF0000WAVE' + '0000');
  const ogg = Buffer.from('OggS' + '000000000000');
  const mp4 = Buffer.from('0000ftypisom0000');
  const mp3 = Buffer.from([0xff, 0xfb, ...Array(12).fill(0)]);
  assert.equal(validAudioSignature(webm, 'audio/webm'), true);
  assert.equal(validAudioSignature(wav, 'audio/wav'), true);
  assert.equal(validAudioSignature(ogg, 'audio/ogg'), true);
  assert.equal(validAudioSignature(mp4, 'audio/mp4'), true);
  assert.equal(validAudioSignature(mp3, 'audio/mpeg'), true);
  assert.equal(validAudioSignature(webm, 'audio/mpeg'), false);
  assert.equal(validAudioSignature(Buffer.from('<html>fake</html>'), 'audio/webm'), false);
});
