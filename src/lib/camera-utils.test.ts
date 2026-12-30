import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_FILTERS,
  acquireCameraStream,
  classifyCameraError,
  combineFilterWithBrightness,
  computeCaptureFrame,
  cycleCameraTimer,
  formatRecordingDuration,
  getCameraFilterCss,
  pickSupportedVideoMimeType,
  shouldMirrorCamera,
  stopMediaStream,
  toggleCameraFacing,
} from './camera-utils';

test('toggleCameraFacing flips between user and environment', () => {
  assert.equal(toggleCameraFacing('user'), 'environment');
  assert.equal(toggleCameraFacing('environment'), 'user');
});

test('shouldMirrorCamera mirrors only front-facing camera', () => {
  assert.equal(shouldMirrorCamera('user'), true);
  assert.equal(shouldMirrorCamera('environment'), false);
});

test('stopMediaStream stops every track and tolerates null/errors', () => {
  assert.equal(stopMediaStream(null), 0);
  assert.equal(stopMediaStream(undefined), 0);

  let stoppedCount = 0;
  const count = stopMediaStream({
    getTracks: () => [
      { stop: () => { stoppedCount += 1; } },
      { stop: () => { throw new Error('already stopped'); } },
      { stop: () => { stoppedCount += 1; } },
    ],
  });

  assert.equal(stoppedCount, 2);
  assert.equal(count, 2);
});

test('classifyCameraError maps browser errors and preserves exact name and message', () => {
  const denied = classifyCameraError({ name: 'NotAllowedError', message: 'Permission denied' });
  assert.equal(denied.kind, 'denied');
  assert.equal(denied.headline, 'Camera unavailable — upload media instead');
  assert.equal(denied.errorName, 'NotAllowedError');
  assert.equal(denied.errorMessage, 'Permission denied');

  const notFound = classifyCameraError({ name: 'NotFoundError', message: 'Requested device not found' });
  assert.equal(notFound.kind, 'not-found');
  assert.equal(notFound.errorName, 'NotFoundError');
  assert.equal(notFound.errorMessage, 'Requested device not found');

  const busy = classifyCameraError({ name: 'NotReadableError', message: 'Could not start video source' });
  assert.equal(busy.kind, 'busy');
  assert.equal(busy.errorName, 'NotReadableError');
  assert.equal(busy.errorMessage, 'Could not start video source');

  const unsupported = classifyCameraError({ name: 'UnsupportedError' });
  assert.equal(unsupported.kind, 'unsupported');
  assert.equal(unsupported.errorName, 'UnsupportedError');

  const unknown = classifyCameraError(new Error('boom'));
  assert.equal(unknown.kind, 'unknown');
  assert.equal(unknown.errorName, 'Error');
  assert.equal(unknown.errorMessage, 'boom');
});

test('acquireCameraStream requests video-only in photo mode and retries { video: true } on OverconstrainedError/NotFoundError', async () => {
  const fakeStream = { getTracks: () => [] };
  const calls: MediaStreamConstraints[] = [];

  // Photo mode succeeds with audio: false
  const ok = await acquireCameraStream(async (c) => {
    calls.push(c);
    return fakeStream;
  }, 'user', false);
  assert.equal(ok.audioEnabled, false);
  assert.equal(ok.usedFallbackConstraint, false);
  assert.deepEqual(calls, [{ video: { facingMode: 'user' }, audio: false }]);

  // OverconstrainedError triggers fallback to { video: true }
  const retryCalls: MediaStreamConstraints[] = [];
  const over = await acquireCameraStream(async (c) => {
    retryCalls.push(c);
    if (retryCalls.length === 1) {
      throw { name: 'OverconstrainedError', message: 'facingMode unsatisfiable' };
    }
    return fakeStream;
  }, 'environment', false);
  assert.equal(over.usedFallbackConstraint, true);
  assert.equal(over.audioEnabled, false);
  assert.deepEqual(retryCalls, [
    { video: { facingMode: 'environment' }, audio: false },
    { video: true },
  ]);

  // NotFoundError also triggers fallback to { video: true }
  const notFoundCalls: MediaStreamConstraints[] = [];
  const nf = await acquireCameraStream(async (c) => {
    notFoundCalls.push(c);
    if (notFoundCalls.length === 1) {
      throw { name: 'NotFoundError', message: 'no rear camera' };
    }
    return fakeStream;
  }, 'environment', false);
  assert.equal(nf.usedFallbackConstraint, true);
  assert.deepEqual(notFoundCalls, [
    { video: { facingMode: 'environment' }, audio: false },
    { video: true },
  ]);
});

test('acquireCameraStream video mode falls back gracefully when mic is blocked', async () => {
  const fakeStream = { getTracks: () => [] };
  const calls: MediaStreamConstraints[] = [];

  const result = await acquireCameraStream(async (c) => {
    calls.push(c);
    if (c.audio === true) {
      throw { name: 'NotAllowedError', message: 'Microphone denied' };
    }
    return fakeStream;
  }, 'user', true);

  assert.equal(result.audioEnabled, false);
  assert.deepEqual(calls, [
    { video: { facingMode: 'user' }, audio: true },
    { video: { facingMode: 'user' }, audio: false },
  ]);
});

test('computeCaptureFrame preserves aspect ratio and caps longest edge', () => {
  assert.equal(computeCaptureFrame(0, 720), null);
  assert.equal(computeCaptureFrame(1280, -1), null);

  const hd = computeCaptureFrame(1280, 720, 1600);
  assert.deepEqual(hd, {
    sourceX: 0,
    sourceY: 0,
    sourceWidth: 1280,
    sourceHeight: 720,
    destWidth: 1280,
    destHeight: 720,
  });

  const uhd = computeCaptureFrame(3840, 2160, 1600);
  assert.deepEqual(uhd, {
    sourceX: 0,
    sourceY: 0,
    sourceWidth: 3840,
    sourceHeight: 2160,
    destWidth: 1600,
    destHeight: 900,
  });
});

test('camera filters resolve CSS strings and combine with brightness boost', () => {
  assert.deepEqual(
    CAMERA_FILTERS.map((f) => f.label),
    ['Normal', 'Warm', 'Cool', 'B&W', 'Vivid']
  );
  assert.equal(getCameraFilterCss('normal'), 'none');
  assert.equal(getCameraFilterCss(undefined), 'none');
  assert.match(getCameraFilterCss('bw'), /grayscale\(1\)/);
  assert.equal(combineFilterWithBrightness('none', false), 'none');
  assert.equal(combineFilterWithBrightness('none', true), 'brightness(1.14)');
  assert.equal(
    combineFilterWithBrightness(getCameraFilterCss('warm'), true),
    `${getCameraFilterCss('warm')} brightness(1.14)`
  );
});

test('cycleCameraTimer cycles 0 -> 3 -> 5 -> 0', () => {
  assert.equal(cycleCameraTimer(0), 3);
  assert.equal(cycleCameraTimer(3), 5);
  assert.equal(cycleCameraTimer(5), 0);
});

test('formatRecordingDuration formats seconds as MM:SS safely', () => {
  assert.equal(formatRecordingDuration(0), '00:00');
  assert.equal(formatRecordingDuration(9.9), '00:09');
  assert.equal(formatRecordingDuration(65), '01:05');
  assert.equal(formatRecordingDuration(-4), '00:00');
});

test('pickSupportedVideoMimeType prefers first supported candidate', () => {
  assert.equal(
    pickSupportedVideoMimeType((mime) => mime === 'video/webm'),
    'video/webm'
  );
  assert.equal(
    pickSupportedVideoMimeType((mime) => mime === 'video/mp4'),
    'video/mp4'
  );
  assert.equal(pickSupportedVideoMimeType(() => false), '');
});
