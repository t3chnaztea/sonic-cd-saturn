'use strict';
// Bad-input diagnosis for the Easy Patcher. Synthetic bytes only, no game data.
// Every case runs through the real path: SonicPatch.apply (diagnose, splitUS,
// per-file size and SHA-256 checks) and SonicPatch.describe (what worker.js posts).
// Run: node tools/test-patcher-errors.cjs   (also runs the catalog self-test and
// tools/test-browser-patch.cjs)
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const run = file => process.stdout.write(execFileSync(process.execPath, [path.join(root, file)], {encoding: 'utf8'}));
run('web/patcher/patcher-errors.test.js');
run('tools/test-browser-patch.cjs');

const engine = require('../web/patcher/engine.js');
const PE = require('../web/patcher/patcher-errors.js');
const sha = b => createHash('sha256').update(b).digest('hex');
const SYNC = Buffer.from([0x00, ...Array(10).fill(0xff), 0x00]);
// Raw Sega CD track 1 with a header region letter at 0x1F0 of the system area.
const segaTrack1 = (region, size = 4096) => { const b = Buffer.alloc(size, 7); SYNC.copy(b, 0); b.write('SEGADISCSYSTEM  ', 16, 'latin1'); b.fill(0x20, 16 + 0x1f0, 16 + 0x200); b.write(region, 16 + 0x1f0, 'latin1'); return b; };
const JP = n => `Sonic the Hedgehog CD (Japan) (Track ${String(n).padStart(2, '0')}).bin`;
const US = n => `Sonic CD (USA) (Track ${String(n).padStart(2, '0')}).bin`;
const JP_CUE = 'Sonic the Hedgehog CD (Japan).cue';
const jpCue = Buffer.from(`FILE "${JP(1)}" BINARY\n  TRACK 01 MODE1/2352\n    INDEX 01 00:00:00\n`);
const jpTracks = [null, segaTrack1('J'), Buffer.alloc(3000, 2), Buffer.alloc(2000, 3)];
// U.S. split set: track 2 must exceed the 353,920-byte trim.
const usTracks = Array.from({length: 36}, (_, n) => n === 0 ? null : n === 1 ? segaTrack1('U', 2352) : n === 2 ? Buffer.alloc(353920 + 64, 2) : Buffer.from([n]));
const usBin = Buffer.concat([usTracks[1], Buffer.concat(usTracks.slice(2)).subarray(353920), Buffer.alloc(1120)]);
const US_CUE_SHA = '8667fe20fb207abb8edaff2285d36c78a39139a722c24da125415aaec06e127a';
const bios = Buffer.from('synthetic BIOS words 0123456789abcdef');
// Output image: a Saturn header (literal payload) then the Japanese CUE bytes.
const payload = Buffer.alloc(8192, 9); SYNC.copy(payload, 0); payload.write('SEGA SEGASATURN ', 16, 'latin1');
const output = Buffer.concat([payload, jpCue]);
const outCue = 'FILE "sonic-cd-saturn-prototype.bin" BINARY\n  TRACK 01 MODE1/2352\n    INDEX 01 00:00:00\n';
const release = {version: 'V0.086', binName: 'sonic-cd-saturn-prototype.bin', cueName: 'sonic-cd-saturn-prototype.cue', binBytes: output.length, binSha256: sha(output), cueSha256: sha(outCue)};
const src = (role, name, b) => ({role, name, bytes: b.length, sha256: sha(b)});
const header = {format: 1, version: 'V0.086',
  sources: [src('jp', JP_CUE, jpCue), ...[1, 2, 3].map(n => src('jp', JP(n), jpTracks[n])), src('us', 'sonic.bin', usBin), {role: 'us', name: 'sonic.cue', bytes: 2140, sha256: US_CUE_SHA}, src('bios', 'bios_CD_U.bin', bios)],
  target: {bytes: output.length, sha256: sha(output), cue: outCue, cue_sha256: sha(outCue)},
  ops: [{kind: 'literal', offset: 0, length: payload.length}, {kind: 'source', index: 0, offset: 0, length: jpCue.length}]};
const text = Buffer.from(JSON.stringify(header)), prefix = Buffer.alloc(12);
prefix.write('SCSP082\n'); prefix.writeUInt32LE(text.length, 8);
const bundle = () => new Blob([prefix, text, payload]);
const f = (role, name, b) => ({role, file: new File([b], name)});
const jpSet = () => [f('jp', JP_CUE, jpCue), ...[1, 2, 3].map(n => f('jp', JP(n), jpTracks[n]))];
const usSplit = () => [...Array.from({length: 35}, (_, i) => f('us', US(i + 1), usTracks[i + 1])), f('us', 'Sonic CD (USA).cue', 'FILE')];
const good = () => [...jpSet(), ...usSplit(), f('bios', 'any name.rom', bios)];
const swap = (files, role, name, next) => files.map(x => x.role === role && x.file.name === name ? next : x);
const drop = (files, pred) => files.filter(x => !pred(x));
const head = (bytes) => { const b = Buffer.alloc(4096); bytes.forEach(([o, a]) => Buffer.from(a).copy(b, o)); return b; };

async function expectCode(label, files, code, re, legacy) {
  let thrown;
  try { await engine.apply(bundle(), files, release); } catch (e) { thrown = e; }
  assert.ok(thrown, `${label}: expected a rejection`);
  const {message, error} = engine.describe(thrown, {});
  assert.equal(error.code, code, `${label}: ${message}`);
  const all = `${error.title} ${error.detail} ${error.next}`;
  if (re) assert.match(all, re, label);
  if (legacy) assert.match(message, legacy, label + ' (legacy status text)');
  assert.match(error.help, /^https:\/\/github\.com\/t3chnaztea\/sonic-cd-saturn#[a-z-]+$/, label + ' help link');
  assert.ok(!/[\u2013\u2014]/.test(all), label + ': no en or em dashes');
  assert.ok(!/archive\.org|vimm|myrient|romsfun|download (the|a) (game|rom|iso)/i.test(all), label + ': no game sources');
  console.log(`ok ${code.padEnd(19)} ${label}`);
  return error;
}

async function main() {
  // Clean inputs pass and build the target. Split U.S. set without its CUE also passes.
  const built = await engine.apply(bundle(), good(), release);
  assert.equal(sha(Buffer.from(await built.bin.arrayBuffer())), release.binSha256);
  await engine.apply(bundle(), drop(good(), x => x.file.name === 'Sonic CD (USA).cue'), release);
  await engine.apply(bundle(), [...jpSet(), f('us', 'sonic.bin', usBin), f('us', 'sonic.cue', (await engine.splitUS(usSplit())).find(x => x.file.name === 'sonic.cue').file), f('bios', 'b.bin', Buffer.from(bios).swap16 ? Buffer.from(bios) : bios)], release);
  console.log('ok accepted            clean split set, split set without CUE, single sonic.bin/sonic.cue');

  // Archives and compressed images.
  await expectCode('ZIP', swap(good(), 'jp', JP(2), f('jp', 'Sonic CD.zip', head([[0, [0x50, 0x4b, 3, 4]]]))), 'ARCHIVE', /ZIP archive.*Extract it/);
  await expectCode('7z', swap(good(), 'jp', JP(2), f('jp', 'Sonic CD.7z', head([[0, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]]]))), 'ARCHIVE', /7-Zip/);
  await expectCode('RAR', swap(good(), 'us', US(1), f('us', 'Sonic CD.rar', head([[0, Buffer.from('Rar!\x1a\x07\x00', 'latin1')]]))), 'ARCHIVE', /RAR/);
  await expectCode('BIOS in a ZIP', swap(good(), 'bios', 'any name.rom', f('bios', 'bios.zip', head([[0, [0x50, 0x4b, 3, 4]]]))), 'ARCHIVE', /ZIP/);
  await expectCode('CHD', swap(good(), 'us', US(1), f('us', 'Sonic CD (USA).chd', head([[0, Buffer.from('MComprHD')]]))), 'COMPRESSED_IMAGE', /chdman extractcd/);
  await expectCode('ECM', swap(good(), 'jp', JP(1), f('jp', JP(1) + '.ecm', head([[0, Buffer.from('ECM\0', 'latin1')]]))), 'COMPRESSED_IMAGE', /unecm/);
  await expectCode('empty file', swap(good(), 'jp', JP(3), f('jp', JP(3), Buffer.alloc(0))), 'EMPTY_FILE', /0 bytes/);
  await expectCode('saved web page', swap(good(), 'jp', JP(3), f('jp', JP(3), Buffer.from('<!DOCTYPE html><title>x</title>'))), 'WRONG_FILE', /web page/);
  await expectCode('ISO instead of BIN/CUE', swap(good(), 'jp', JP(3), f('jp', 'Sonic CD (Japan).iso', Buffer.alloc(64, 1))), 'NOT_BIN_CUE', /\.iso file.*BIN\/CUE/);

  // CUE and BIN pairing, track counts, single-BIN images.
  await expectCode('Japanese CUE without BINs', [f('jp', JP_CUE, jpCue), ...usSplit(), f('bios', 'b', bios)], 'SHEET_ONLY', /every BIN/);
  await expectCode('U.S. CUE without BINs', [...jpSet(), f('us', 'Sonic CD (USA).cue', 'FILE "x" BINARY'), f('bios', 'b', bios)], 'SHEET_ONLY', /every BIN/);
  await expectCode('Japanese BINs without CUE', drop(good(), x => x.file.name === JP_CUE), 'MISSING_CUE', /Japan\)\.cue/, /Missing original file/);
  await expectCode('sonic.bin without sonic.cue', [...jpSet(), f('us', 'sonic.bin', usBin), f('bios', 'b', bios)], 'MISSING_CUE', /sonic\.cue/);
  await expectCode('Japanese track missing', drop(good(), x => x.file.name === JP(2)), 'MISSING_FILES', /1 track is missing.*Missing track: 2\./, /Missing original file/);
  await expectCode('Japanese tracks renamed', good().map(x => x.role === 'jp' && x.file.name !== JP_CUE ? f('jp', x.file.name.replace('Hedgehog ', ''), x.file) : x), 'MISSING_FILES', /3 tracks are missing.*other names/);
  await expectCode('U.S. tracks missing', drop(good(), x => x.file.name === US(7) || x.file.name === US(9)), 'MISSING_FILES', /2 tracks are missing.*7, 9/, /Missing U\.S\. BIN track 7/);
  await expectCode('extra U.S. track', [...good(), f('us', US(36), Buffer.from([36]))], 'EXTRA_FILES', /track 36.*35 tracks/, /needs 35 BIN tracks/);
  await expectCode('two BIOS files', [...good(), f('bios', 'b2.bin', bios)], 'EXTRA_FILES', /one BIOS/, /Select one BIOS file only/);
  await expectCode('no BIOS', drop(good(), x => x.role === 'bios'), 'MISSING_FILES', /BIOS is missing/, /Missing original file: the U\.S\. Sega CD BIOS/);
  await expectCode('merged Japanese BIN', [f('jp', JP_CUE, jpCue), f('jp', 'Sonic the Hedgehog CD (Japan).bin', segaTrack1('J', 9000)), ...usSplit(), f('bios', 'b', bios)], 'SINGLE_BIN', /35-track BIN\/CUE set/);
  const chdSized = await expectCode('merged U.S. BIN, pinned size', [...jpSet(), f('us', 'Sonic CD (USA).bin', Buffer.alloc(usBin.length, 5)), f('us', 'Sonic CD (USA).cue', 'FILE'), f('bios', 'b', bios)], 'SINGLE_BIN', /sonic\.bin and sonic\.cue/);
  assert.match(chdSized.next, /chdman extractcd/);
  const otherSized = await expectCode('merged U.S. BIN, other size', [...jpSet(), f('us', 'Sonic CD (USA).bin', Buffer.alloc(999, 5)), f('bios', 'b', bios)], 'SINGLE_BIN');
  assert.doesNotMatch(otherSized.next, /chdman/);

  // Size and checksum.
  await expectCode('Japanese track too small', swap(good(), 'jp', JP(2), f('jp', JP(2), Buffer.alloc(2999, 2))), 'TOO_SMALL', /2,999 bytes.*3,000 bytes.*your own clean dump of the supported Japanese disc/, /Wrong size: .*Track 02/);
  await expectCode('Japanese track too large', swap(good(), 'jp', JP(3), f('jp', JP(3), Buffer.alloc(2500, 3))), 'TOO_LARGE', /2,500 bytes/, /Wrong size/);
  await expectCode('Japanese track wrong checksum', swap(good(), 'jp', JP(3), f('jp', JP(3), Buffer.alloc(2000, 4))), 'CHECKSUM_MISMATCH', new RegExp(sha(jpTracks[3])), /Checksum failed: .*Track 03/);
  await expectCode('U.S. tracks wrong audio', swap(good(), 'us', US(5), f('us', US(5), Buffer.from([0xee]))), 'CHECKSUM_MISMATCH', /your 35 U\.S\. tracks, joined/, /Checksum failed: sonic\.bin/);
  await expectCode('BIOS wrong size', swap(good(), 'bios', 'any name.rom', f('bios', 'bios.bin', Buffer.alloc(bios.length + 4))), 'TOO_LARGE', /Model 2 U\.S\. BIOS v2\.00W/, /Wrong size.*v2\.00W/);
  const otherBios = Buffer.from(bios); otherBios[0] ^= 0xff;
  await expectCode('BIOS other revision', swap(good(), 'bios', 'any name.rom', f('bios', 'bios.bin', otherBios)), 'CHECKSUM_MISMATCH', /Model 1 \(v1\.10\)/, /Checksum failed.*Model 1 \(v1\.10\) BIOS and other revisions are not supported/);

  // Already patched output, Saturn images and wrong regions.
  await expectCode('patched BIN picked as a track', swap(good(), 'jp', JP(1), f('jp', release.binName, output)), 'ALREADY_PATCHED', /V0\.086 output BIN.*directly/);
  await expectCode('patched CUE picked', swap(good(), 'us', 'Sonic CD (USA).cue', f('us', release.cueName, outCue)), 'ALREADY_PATCHED', /V0\.086 output CUE/);
  await expectCode('older Saturn build', swap(good(), 'jp', JP(1), f('jp', 'sonic-cd-saturn-v0085.bin', Buffer.concat([payload, Buffer.alloc(100)]))), 'SATURN_IMAGE', /Saturn/);
  await expectCode('U.S. disc in the Japanese slot (header)', swap(good(), 'jp', JP(1), f('jp', JP(1), segaTrack1('U'))), 'WRONG_REGION', /This is the U\.S\. disc.*supported Japanese disc/);
  await expectCode('European disc in the Japanese slot (header)', swap(good(), 'jp', JP(1), f('jp', JP(1), segaTrack1('E'))), 'WRONG_REGION', /European/);
  await expectCode('Japanese tracks in the U.S. slot (names)', [...jpSet(), ...Array.from({length: 35}, (_, i) => f('us', JP(i + 1), usTracks[i + 1])), f('bios', 'b', bios)], 'WRONG_REGION', /This is the Japanese disc/);
  await expectCode('European disc in the U.S. slot (header)', swap(good(), 'us', US(1), f('us', US(1), segaTrack1('E', 2352))), 'WRONG_REGION', /European/);

  // Redump "Sonic CD (USA)" disc 29188 pins. The real pins are hundreds of MB, so
  // the test points US_REDUMP at the synthetic tracks; the code path is the same.
  const R = engine.US_REDUMP, sha1 = b => createHash('sha1').update(b).digest('hex');
  assert.equal(R.redump.url, 'http://redump.org/disc/29188/');
  assert.equal(R.track1.bytes, 139381872); assert.equal(R.totalBytes, 601702752); assert.equal(R.track13.crc32, 'c41a848e');
  assert.equal(await engine.crc32(new Blob(['123456789'])), 'cbf43926');
  const re125 = Buffer.from([0xa5]), alt = Buffer.from([0x5a]), odd = Buffer.from([0x77]);
  Object.assign(R, {joinedSha256: sha(usBin), totalBytes: usTracks.slice(1).reduce((n, b) => n + b.length, 0),
    track1: {...R.track1, bytes: usTracks[1].length, sha1: sha1(usTracks[1]), md5: undefined, crc32: undefined},
    track13: {crc32: await engine.crc32(new Blob([usTracks[13]]))},
    pressings: [{...R.pressings[0], crc32: await engine.crc32(new Blob([re125]))}, {...R.pressings[1], crc32: await engine.crc32(new Blob([alt]))}]});
  await engine.apply(bundle(), good(), release);
  await expectCode('RE125 pressing (24557)', swap(good(), 'us', US(13), f('us', US(13), re125)), 'WRONG_REGION', /RE125 pressing of Sonic CD \(USA\), Redump disc 24557.*redump\.org\/disc\/29188/, /Checksum failed: sonic\.bin/);
  await expectCode('RE125 Alt pressing (29653)', swap(good(), 'us', US(13), f('us', US(13), alt)), 'WRONG_REGION', /RE125 Alt pressing.*29653/);
  await expectCode('unknown track 13', swap(good(), 'us', US(13), f('us', US(13), odd)), 'CHECKSUM_MISMATCH', /likely the RE125 pressing \(Redump disc 24557 or 29653\).*track 13.*redump\.org\/disc\/29188/);
  const t1 = Buffer.from(usTracks[1]); t1[2000] ^= 1;
  await expectCode('U.S. track 1 wrong checksum', swap(good(), 'us', US(1), f('us', US(1), t1)), 'CHECKSUM_MISMATCH', new RegExp('Track 01: 2,352 bytes, SHA-1 ' + R.track1.sha1));
  await expectCode('U.S. track 1 wrong size', swap(good(), 'us', US(1), f('us', US(1), Buffer.concat([usTracks[1], Buffer.alloc(16)]))), 'TOO_LARGE', /Redump entry for Sonic CD \(USA\) \(http:\/\/redump\.org\/disc\/29188\/\)/);
  await expectCode('U.S. track 2 short', swap(good(), 'us', US(2), f('us', US(2), usTracks[2].subarray(0, usTracks[2].length - 4))), 'TOO_SMALL', /all 35 BIN tracks/, /Wrong size: sonic\.bin/);

  // Memory, runtime, network and unexpected errors (what worker.js posts).
  class Huge extends File { arrayBuffer() { return Promise.reject(new RangeError('Array buffer allocation failed')); } }
  let oom; try { await engine.apply(bundle(), swap(good(), 'jp', JP(2), {role: 'jp', file: new Huge([jpTracks[2]], JP(2))}), release); } catch (e) { oom = engine.describe(e, {}).error; }
  assert.equal(oom.code, 'OUT_OF_MEMORY'); assert.match(oom.next, /Close other tabs/);
  assert.equal(engine.describe(new Error('Your browser ran out of memory at step 23 of 56 (background_tables.py). Your files passed every check.'), {}).error.code, 'OUT_OF_MEMORY');
  assert.equal(engine.describe(Object.assign(new Error('The Python runtime did not start: x'), {stage: 'runtime', cause: new RangeError('WebAssembly.Memory(): could not allocate memory')}), {}).error.code, 'OUT_OF_MEMORY');
  assert.equal(engine.describe(Object.assign(new Error('The Python runtime did not start: x'), {stage: 'runtime', cause: new WebAssembly.CompileError('bad')}), {}).error.code, 'BROWSER_UNSUPPORTED');
  assert.equal(engine.describe(new Error('A required patcher file is unavailable.'), {}).error.code, 'NETWORK');
  const bug = engine.describe(new TypeError('x is undefined'), {}).error;
  assert.equal(bug.code, 'UNEXPECTED');
  assert.match(bug.diagnostic, /^sonic-cd-saturn-patcher V0\.086 \| catalog \d+\.\d+\.\d+ \| .* \| err TypeError: x is undefined$/);
  assert.ok(!/at .*:\d+:\d+/.test(bug.diagnostic), 'no stack trace in the diagnostic');
  assert.ok(!/\/Users\/|\\Users\\/.test(JSON.stringify(bug)), 'no local paths');
  assert.match(PE.issueUrl(bug.diagnostic, bug.title), /^https:\/\/github\.com\/t3chnaztea\/sonic-cd-saturn\/issues\/new\?/);
  console.log('ok OUT_OF_MEMORY / BROWSER_UNSUPPORTED / NETWORK / UNEXPECTED via describe()');

  // Page load checks (app.js calls browserCheck() with the real window).
  const desktop = {navigator: {userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0'}, File, Blob, crypto: globalThis.crypto, Worker: function () {}, WebAssembly};
  assert.equal(PE.browserCheck(desktop), null);
  const phone = PE.browserCheck({...desktop, navigator: {userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile Safari'}});
  assert.equal(phone.code, 'MOBILE_BROWSER'); assert.equal(phone.warning, true);
  assert.equal(PE.browserCheck({...desktop, WebAssembly: undefined}).code, 'BROWSER_UNSUPPORTED');
  // No option toggles exist in this patcher, so there is nothing to flag as beta.
  assert.equal(PE.betaWarning([]), null);
  console.log('ok MOBILE_BROWSER / BROWSER_UNSUPPORTED on load; no beta options in this patcher');
  console.log('PASS: patcher errors; every bad-input case diagnosed through SonicPatch.apply');
}
main().catch(e => { console.error(e); console.log('FAIL: patcher errors'); process.exitCode = 1; });
