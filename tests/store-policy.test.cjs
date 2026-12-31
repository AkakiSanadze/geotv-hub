'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const sp = require('../store-policy.js');

test('sanitizeImport: valid export round-trips channels and favorites', () => {
  const input = {
    channels: [
      { name: '1TV', urls: ['https://example.com/a.m3u8'], cat: 'მთავარი' },
      { name: 'Custom', urls: ['silk:custom', 'http://example.com/b.m3u8'], cat: 'თემატური', note: 'შენიშვნა', vlcUrl: 'https://example.com/vlc' }
    ],
    favorites: [1],
    version: 8
  };
  const res = sp.sanitizeImport(JSON.stringify(input));
  assert.ok(res);
  assert.equal(res.channels.length, 2);
  assert.deepEqual(res.channels[0], { name: '1TV', urls: ['https://example.com/a.m3u8'], cat: 'მთავარი' });
  assert.deepEqual(res.channels[1], {
    name: 'Custom', urls: ['silk:custom', 'http://example.com/b.m3u8'],
    cat: 'თემატური', note: 'შენიშვნა', vlcUrl: 'https://example.com/vlc'
  });
  assert.deepEqual(res.favorites, [1]);
});

test('sanitizeImport: invalid JSON or shape returns null', () => {
  assert.equal(sp.sanitizeImport('{not json'), null);
  assert.equal(sp.sanitizeImport(null), null);
  assert.equal(sp.sanitizeImport({}), null);
  assert.equal(sp.sanitizeImport({ channels: 'nope' }), null);
  assert.equal(sp.sanitizeImport({ channels: [] }), null);
  assert.equal(sp.sanitizeImport({ channels: [{ name: 'x', urls: [] }] }), null);
});

test('sanitizeImport: drops bad rows, bad url schemes and duplicate names', () => {
  const res = sp.sanitizeImport({
    channels: [
      { name: '', urls: ['https://a/1.m3u8'] },
      { name: 'NoUrl', urls: [] },
      { name: 'BadScheme', urls: ['javascript:alert(1)'] },
      { name: 'Dup', urls: ['https://a/1.m3u8'] },
      { name: 'Dup', urls: ['https://a/2.m3u8'] },
      { name: 'OK', urls: ['https://a/3.m3u8', 'https://a/3.m3u8'] }
    ]
  });
  assert.ok(res);
  assert.equal(res.channels.length, 2);
  assert.deepEqual(res.channels.map(c => c.name), ['Dup', 'OK']);
  assert.deepEqual(res.channels[1].urls, ['https://a/3.m3u8']);
});

test('sanitizeImport: favorites indexes are remapped after dropped rows, names also accepted', () => {
  const res = sp.sanitizeImport({
    channels: [
      { name: 'Bad', urls: ['ftp://nope'] },
      { name: 'A', urls: ['https://a/1.m3u8'] },
      { name: 'B', urls: ['https://a/2.m3u8'] }
    ],
    favorites: [2, 0, 'A', 99, 'nope']
  });
  assert.deepEqual(res.favorites, [1, 0]);
});

test('sanitizeImport: fields are trimmed and capped', () => {
  const big = 'https://a/' + 'x'.repeat(2000);
  const res = sp.sanitizeImport({
    channels: [{ name: '  Name  ', urls: ['  https://a/1.m3u8  ', big], note: 123, vlcUrl: 'silk:nope' }]
  });
  assert.equal(res.channels[0].name, 'Name');
  assert.equal(res.channels[0].urls.length, 2);
  assert.equal(res.channels[0].urls[1].length, 1000);
  assert.equal(res.channels[0].note, undefined);
  assert.equal(res.channels[0].vlcUrl, undefined);
});

test('sanitizeImport: caps channel count at MAX_CHANNELS', () => {
  const channels = [];
  for (let i = 0; i < 250; i++) channels.push({ name: 'C' + i, urls: ['https://a/' + i + '.m3u8'] });
  const res = sp.sanitizeImport({ channels });
  assert.equal(res.channels.length, sp.MAX_CHANNELS);
});

test('sanitizeImport: prototype-named channels survive and SILK: is normalized', () => {
  const res = sp.sanitizeImport({
    channels: [
      { name: '__proto__', urls: ['https://a/1.m3u8'] },
      { name: 'constructor', urls: ['SILK:GPB'] },
      { name: 'Normal', urls: ['https://a/3.m3u8'] }
    ],
    favorites: ['__proto__', 'constructor']
  });
  assert.ok(res);
  assert.deepEqual(res.channels.map(c => c.name), ['__proto__', 'constructor', 'Normal']);
  assert.deepEqual(res.channels[1].urls, ['silk:gpb']);
  assert.deepEqual(res.favorites, [0, 1]);
});

test('sanitizeImport: caps URLs per channel at MAX_URLS', () => {
  const urls = Array.from({ length: 25 }, (_, i) => 'https://a/' + i + '.m3u8');
  const res = sp.sanitizeImport({ channels: [{ name: 'Big', urls }] });
  assert.ok(res);
  assert.equal(res.channels[0].urls.length, sp.MAX_URLS);
});

test('sanitizeStored: corrupt rows are dropped, favorites/last remapped, scalars clamped', () => {
  const res = sp.sanitizeStored({
    version: '10',
    channels: [
      null,
      { name: 'Bad' },
      { name: 'A', urls: ['https://a/1.m3u8'] },
      { name: 'A', urls: ['https://a/dup.m3u8'] },
      { name: 'B', urls: ['silk:b'] }
    ],
    favorites: 'not-array',
    lastChannel: 4,
    volume: 5,
    muted: 1,
    collapsed: 0,
    filter: 'bogus'
  });
  assert.ok(res);
  assert.equal(res.version, 10);
  assert.deepEqual(res.channels.map(c => c.name), ['A', 'B']);
  assert.deepEqual(res.favorites, []);
  assert.equal(res.lastChannel, 1);
  assert.equal(res.volume, 1);
  assert.equal(res.muted, true);
  assert.equal(res.collapsed, false);
  assert.equal(res.filter, 'bogus');
});

test('sanitizeStored: missing fields stay safe and valid favorites survive', () => {
  const res = sp.sanitizeStored({
    version: 10,
    channels: [{ name: 'A', urls: ['https://a/1.m3u8'] }, { name: 'B', urls: [] }],
    favorites: [0, 'B']
  });
  assert.ok(res);
  assert.deepEqual(res.channels.map(c => c.name), ['A']);
  assert.deepEqual(res.favorites, [0]);
  assert.equal(res.lastChannel, 0);
  assert.equal(res.volume, 1);
});

test('sanitizeStored: invalid input returns null', () => {
  assert.equal(sp.sanitizeStored('{bad'), null);
  assert.equal(sp.sanitizeStored(null), null);
  assert.equal(sp.sanitizeStored({}), null);
  assert.equal(sp.sanitizeStored({ channels: [] }), null);
  assert.equal(sp.sanitizeStored({ channels: [{ name: 'X', urls: [] }] }), null);
});

test('isValidUrl / isValidVlcUrl validate modal input', () => {
  assert.equal(sp.isValidUrl('https://a/x.m3u8'), true);
  assert.equal(sp.isValidUrl('silk:gpb'), true);
  assert.equal(sp.isValidUrl('SILK:GPB'), true);
  assert.equal(sp.isValidUrl('javascript:alert(1)'), false);
  assert.equal(sp.isValidUrl('silk:../../admin'), false);
  assert.equal(sp.isValidUrl(''), false);
  assert.equal(sp.isValidVlcUrl('http://a/x'), true);
  assert.equal(sp.isValidVlcUrl(''), true);
  assert.equal(sp.isValidVlcUrl('silk:nope'), false);
});
