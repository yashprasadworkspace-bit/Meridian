import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OTT_LAUNCHER_DATA,
  YOUTUBE_CATALOG,
  extractYouTubeVideoId,
  formatPlaybackTime,
  searchYouTubeCatalog,
} from './watch-catalog';

test('YouTube catalog starts empty', () => {
  assert.deepEqual(YOUTUBE_CATALOG, []);
  assert.deepEqual(searchYouTubeCatalog(''), []);
});

test('extractYouTubeVideoId handles watch URLs, youtu.be, shorts, embed, and raw IDs', () => {
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/watch?v=abcdefghijk'),
    'abcdefghijk'
  );
  assert.equal(extractYouTubeVideoId('https://youtu.be/invalid?t=12'), null);
  assert.equal(extractYouTubeVideoId('https://youtu.be/lmnopqrstuv?t=12'), 'lmnopqrstuv');
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/embed/mnopqrstuvw'),
    'mnopqrstuvw'
  );
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/shorts/opqrstuvwxy'),
    'opqrstuvwxy'
  );
  assert.equal(extractYouTubeVideoId('abcdefghijk'), 'abcdefghijk');
  assert.equal(extractYouTubeVideoId('not a url'), null);
});

test('searchYouTubeCatalog returns no mock recommendations', () => {
  assert.deepEqual(searchYouTubeCatalog('', 'Lofi'), []);
  assert.deepEqual(searchYouTubeCatalog('video', 'All'), []);
});

test('formatPlaybackTime formats seconds and hours cleanly', () => {
  assert.equal(formatPlaybackTime(0), '0:00');
  assert.equal(formatPlaybackTime(65), '1:05');
  assert.equal(formatPlaybackTime(3661), '1:01:01');
});

test('OTT_LAUNCHER_DATA includes launchers without seeded title picks', () => {
  assert.equal(OTT_LAUNCHER_DATA.netflix.title, 'Netflix');
  assert.equal(OTT_LAUNCHER_DATA.prime.title, 'Prime Video');
  assert.equal(OTT_LAUNCHER_DATA.hotstar.title, 'JioHotstar');
  assert.deepEqual(OTT_LAUNCHER_DATA.netflix.nowWatchingPicks, []);
});
