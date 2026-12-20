'use strict';
// Local source/literal/derive recipes. Downloads require the release hashes.
const SonicPatch = (() => {
  const MAGIC = 'SCSP082\n';
  const fail = message => { throw new Error(message); };
  const integer = n => Number.isSafeInteger(n) && n >= 0;
  const hash = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
  const name = s => typeof s === 'string' && s.length > 0 && s.length < 256 && !/[\\/\x00-\x1f]/.test(s);
  const relative = s => typeof s === 'string' && s.length > 0 && s.length < 256 &&
    !/[\\\x00-\x1f]/.test(s) && s.split('/').every(p => p && p !== '.' && p !== '..');
  const role = s => s === undefined || ['jp', 'us', 'bios'].includes(s);
  // The recipe pins one U.S. image, sonic.bin/sonic.cue (a chdman extraction).
  // The common Redump "Sonic CD (USA)" set has 35 split tracks with the same
  // audio. Rebuild the pinned layout from it: keep track 1, join tracks 2-35,
  // drop the first 353,920 bytes of that audio (the 150-sector track 2 pregap
  // plus a 280-sample read offset) and append 1,120 zero bytes. The pinned
  // size and SHA-256 checks still decide whether the result is accepted.
  const US_CUE = "FILE \"sonic.bin\" BINARY\n  TRACK 01 MODE1/2352\n    INDEX 01 00:00:00\n  TRACK 02 AUDIO\n    PREGAP 00:02:00\n    INDEX 01 13:10:11\n  TRACK 03 AUDIO\n    INDEX 00 13:14:25\n    INDEX 01 13:16:25\n  TRACK 04 AUDIO\n    INDEX 00 15:05:39\n    INDEX 01 15:07:39\n  TRACK 05 AUDIO\n    INDEX 00 16:27:42\n    INDEX 01 16:29:42\n  TRACK 06 AUDIO\n    INDEX 00 17:53:52\n    INDEX 01 17:55:52\n  TRACK 07 AUDIO\n    INDEX 00 19:34:57\n    INDEX 01 19:36:57\n  TRACK 08 AUDIO\n    INDEX 00 20:55:62\n    INDEX 01 20:57:62\n  TRACK 09 AUDIO\n    INDEX 00 22:18:63\n    INDEX 01 22:20:63\n  TRACK 10 AUDIO\n    INDEX 00 24:15:00\n    INDEX 01 24:17:00\n  TRACK 11 AUDIO\n    INDEX 00 25:36:02\n    INDEX 01 25:38:02\n  TRACK 12 AUDIO\n    INDEX 00 26:55:06\n    INDEX 01 26:57:06\n  TRACK 13 AUDIO\n    INDEX 00 28:39:10\n    INDEX 01 28:41:10\n  TRACK 14 AUDIO\n    INDEX 00 29:58:43\n    INDEX 01 30:00:43\n  TRACK 15 AUDIO\n    INDEX 00 31:04:55\n    INDEX 01 31:06:55\n  TRACK 16 AUDIO\n    INDEX 00 32:37:58\n    INDEX 01 32:39:58\n  TRACK 17 AUDIO\n    INDEX 00 33:40:68\n    INDEX 01 33:42:68\n  TRACK 18 AUDIO\n    INDEX 00 35:01:74\n    INDEX 01 35:03:74\n  TRACK 19 AUDIO\n    INDEX 00 36:58:09\n    INDEX 01 37:00:09\n  TRACK 20 AUDIO\n    INDEX 00 38:12:19\n    INDEX 01 38:14:19\n  TRACK 21 AUDIO\n    INDEX 00 39:20:25\n    INDEX 01 39:22:25\n  TRACK 22 AUDIO\n    INDEX 00 40:46:32\n    INDEX 01 40:48:32\n  TRACK 23 AUDIO\n    INDEX 00 41:53:39\n    INDEX 01 41:55:39\n  TRACK 24 AUDIO\n    INDEX 00 43:07:45\n    INDEX 01 43:09:45\n  TRACK 25 AUDIO\n    INDEX 00 44:28:49\n    INDEX 01 44:30:49\n  TRACK 26 AUDIO\n    INDEX 00 45:53:50\n    INDEX 01 45:55:50\n  TRACK 27 AUDIO\n    INDEX 00 46:24:51\n    INDEX 01 46:26:51\n  TRACK 28 AUDIO\n    INDEX 00 46:55:52\n    INDEX 01 46:57:52\n  TRACK 29 AUDIO\n    INDEX 00 47:06:12\n    INDEX 01 47:08:12\n  TRACK 30 AUDIO\n    INDEX 00 47:30:13\n    INDEX 01 47:32:13\n  TRACK 31 AUDIO\n    INDEX 00 47:53:51\n    INDEX 01 47:55:51\n  TRACK 32 AUDIO\n    INDEX 00 48:06:52\n    INDEX 01 48:08:52\n  TRACK 33 AUDIO\n    INDEX 00 50:09:62\n    INDEX 01 50:11:62\n  TRACK 34 AUDIO\n    INDEX 00 52:14:71\n    INDEX 01 52:16:71\n  TRACK 35 AUDIO\n    INDEX 00 53:47:73\n    INDEX 01 53:49:73\n";
  const US_HELP = 'Use the Redump "Sonic CD (USA)" dump, disc 29188: its CUE and all 35 BIN tracks.';
  // Redump "Sonic CD (USA)" (http://redump.org/disc/29188/) is the pressing the
  // pinned sonic.bin comes from. The RE125 pressings (24557, and 29653 "Alt", red
  // CD) differ only in track 13. These numbers only explain a failure; the pinned
  // sonic.bin size and SHA-256 still decide what is accepted. joinedSha256 ties
  // them to the real recipe, so synthetic recipes skip them.
  const US_REDUMP = {
    joinedSha256: '13f42a64e45231276a45fa7b4a094802ddbb7e60bd6af2ffcb90b92638fb3248',
    redump: {url: 'http://redump.org/disc/29188/', title: 'Sonic CD (USA)'},
    track1: {label: 'Track 01', bytes: 139381872, crc32: 'a6184e05', md5: 'ed96420538f989e94480f810d5f90685', sha1: '3c316af52cc9ee8c30976a1cdb66339545dda3bd'},
    totalBytes: 601702752,
    track13: {crc32: 'c41a848e', sha1: '21dcc020dae2a0d650eed76540b54897d34ee889'},
    pressings: [{crc32: '282d4f23', label: 'the RE125 pressing of Sonic CD (USA), Redump disc 24557'},
      {crc32: '8e9aaeaf', label: 'the RE125 Alt pressing of Sonic CD (USA) (red CD), Redump disc 29653'}],
  };
  function splitUS(files) {
    const us = files.filter(f => f && f.file && f.role === 'us');
    if (us.some(f => f.file.name.toLowerCase() === 'sonic.bin')) return files;
    const tracks = [];
    for (const {file} of us) {
      const m = /\(Track (\d+)\)\.bin$/i.exec(file.name);
      if (m) tracks[Number(m[1])] = file;
    }
    if (!tracks.length) return files;
    if (tracks.length > 36) raise(own('EXTRA_FILES', 'The U.S. disc has too many BIN tracks.', `You picked a track ${tracks.length - 1}. The U.S. disc has 35 tracks.`, US_HELP), `The U.S. disc needs 35 BIN tracks. ${US_HELP}`);
    const gone = [];
    for (let n = 1; n <= 35; n++) if (!tracks[n]) gone.push(n);
    if (gone.length) raise(missingTracks('the U.S. disc', gone, US_HELP), `Missing U.S. BIN track ${gone[0]}. ${US_HELP}`);
    const audio = new Blob(tracks.slice(2)).slice(353920);
    const bin = new File([tracks[1], audio, new Uint8Array(1120)], 'sonic.bin');
    bin.joined = true; bin.tracks = tracks;
    const cue = new File([US_CUE], 'sonic.cue', {type: 'text/plain'});
    return files.filter(f => !(f && f.file && f.role === 'us')).concat([{role: 'us', file: bin}, {role: 'us', file: cue}]);
  }
  const DISC = {jp: ['the supported Japanese disc', 'Select the CUE and all 35 BIN tracks from the supported Japanese disc.'],
    us: ['the U.S. disc', US_HELP], bios: ['the U.S. Sega CD BIOS', 'Select the Sega CD Model 2 U.S. BIOS v2.00W, 131,072 bytes, any filename.']};
  const BIOS_UNSUPPORTED = 'The Model 1 (v1.10) BIOS and other revisions are not supported.';
  const disc = r => DISC[r] || DISC.jp;

  // ---------- input diagnosis (patcher-errors.js catalog) ----------
  // Each thrown problem is an Error whose message keeps the legacy sentence and
  // whose fields (code, title, detail, next, help) come from the shared catalog
  // or from the repo-specific codes below. The checks never accept more input.
  const PE = typeof PatcherErrors !== 'undefined' ? PatcherErrors
    : typeof require === 'function' ? require('./patcher-errors.js') : null;
  // The catalog appends '#<code>' itself, so this is the README page without an anchor.
  const TROUBLESHOOTING = 'https://github.com/t3chnaztea/sonic-cd-saturn';
  const ROLE_NAME = {jp: 'the Japanese disc', us: 'the U.S. disc', bios: 'the BIOS'};
  // Sega CD header region letter (offset 0x1F0 of the system area).
  const REGION = {jp: 'J', us: 'U'};
  const KNOWN = {
    jp: [{label: 'the U.S. disc', headerId: 'U'}, {label: 'a European disc', headerId: 'E'}],
    us: [{label: 'the Japanese disc', headerId: 'J'}, {label: 'a European disc', headerId: 'E'}],
  };
  const NAME_REGION = [[/\((USA|US)\)/i, 'U'], [/\((Japan|JP)\)/i, 'J'], [/\((Europe|EU)\)/i, 'E']];
  let RELEASE = null;
  function own(code, title, detail, next) {
    return {code, title, detail, next, help: TROUBLESHOOTING + '#' + code.toLowerCase().replace(/_/g, '-')};
  }
  function raise(problem, legacy) {
    const e = new Error(legacy ? `${legacy} ${problem.title}` : `${problem.title} ${problem.detail} ${problem.next}`);
    throw Object.assign(e, {code: problem.code, title: problem.title, detail: problem.detail, next: problem.next, help: problem.help});
  }
  function missingTracks(where, numbers, help) {
    const list = numbers.length > 6 ? numbers.slice(0, 6).join(', ') + ` and ${numbers.length - 6} more` : numbers.join(', ');
    return own('MISSING_FILES', `${numbers.length} ${numbers.length === 1 ? 'track is' : 'tracks are'} missing from ${where}.`, `Missing track${numbers.length === 1 ? '' : 's'}: ${list}.`, help);
  }
  // Configure the catalog for one input slot and run check().
  function checkAs(role, expected, input, extra) {
    if (!PE) return null;
    const r = RELEASE || {};
    PE.configure(Object.assign({
      project: 'sonic-cd-saturn-patcher', version: r.version || '0', repo: 't3chnaztea/sonic-cd-saturn',
      troubleshootingUrl: TROUBLESHOOTING, redump: null,
      release: disc(role)[0],
      accepted: expected ? [{label: expected.label || expected.name, bytes: expected.bytes, sha256: expected.sha256}] : [],
      patched: r.binSha256 ? [{label: `${r.version} output BIN`, bytes: r.binBytes, sha256: r.binSha256}, {label: `${r.version} output CUE`, sha256: r.cueSha256}] : [],
      known: KNOWN[role] || [], headerIds: REGION[role] ? [REGION[role]] : [],
      extensions: role === 'bios' ? [] : ['bin', 'cue'],
    }, extra || {}));
    return PE.check(Object.assign({headerId: ''}, input));
  }
  const ascii = (b, off, len) => { let s = ''; for (let i = 0; i < len && off + i < b.length; i++) s += String.fromCharCode(b[off + i]); return s; };
  function segaRegion(head) {
    const base = head[0] === 0 && head[1] === 0xff ? 16 : 0;
    if (ascii(head, base, 14) !== 'SEGADISCSYSTEM') return '';
    return ascii(head, base + 0x1f0, 16).replace(/[^A-Z]/g, '');
  }
  // check() treats a missing head as an empty file, so always pass the real first bytes.
  const headOf = async file => new Uint8Array(await file.slice(0, 65536).arrayBuffer());
  const ext = n => (/\.([a-z0-9]+)$/i.exec(n) || [])[1]?.toLowerCase() || '';
  const TRACK = /\(Track (\d+)\)\.bin$/i;
  let CRC_TABLE;
  async function crc32(blob) {
    if (!CRC_TABLE) { CRC_TABLE = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC_TABLE[n] = c >>> 0; } }
    let c = 0xffffffff;
    for (let at = 0; at < blob.size; at += 1 << 22) {
      const b = new Uint8Array(await blob.slice(at, at + (1 << 22)).arrayBuffer());
      for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
    }
    return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
  }
  const redumpActive = data => data.sources.some(x => x.role === 'us' && x.name === 'sonic.bin' && x.sha256 === US_REDUMP.joinedSha256);
  const usRedumpConfig = () => ({redump: US_REDUMP.redump, release: 'Sonic CD (USA)',
    accepted: [US_REDUMP.track1, {label: 'all 35 BIN tracks', bytes: US_REDUMP.totalBytes}]});
  // The joined U.S. BIN failed its size or SHA-256. Explain it per Redump track.
  async function usTracksProblem(tracks, kind) {
    const t = tracks.slice(1), total = t.reduce((n, f) => n + f.size, 0), cfg = usRedumpConfig();
    if (t[0].size !== US_REDUMP.track1.bytes) return checkAs('us', null, {name: t[0].name, size: t[0].size, head: await headOf(t[0])}, Object.assign(cfg, {accepted: [US_REDUMP.track1]}));
    if (total !== US_REDUMP.totalBytes) return checkAs('us', null, {name: 'U.S. tracks', size: total, head: await headOf(t[0])}, Object.assign(cfg, {accepted: [{label: 'all 35 BIN tracks', bytes: US_REDUMP.totalBytes}]}));
    if (kind !== 'checksum') return null;
    const crc13 = await crc32(tracks[13]);
    const pressing = US_REDUMP.pressings.find(x => x.crc32 === crc13);
    if (pressing) return checkAs('us', null, {name: tracks[13].name, size: tracks[13].size, head: await headOf(tracks[13]), headerId: 'redump-' + crc13},
      Object.assign(cfg, {known: [{label: pressing.label, headerId: 'redump-' + crc13}], headerIds: []}));
    const sha1 = hex(await crypto.subtle.digest('SHA-1', await t[0].arrayBuffer()));
    if (sha1 !== US_REDUMP.track1.sha1) return checkAs('us', null, {name: t[0].name, size: t[0].size, head: await headOf(t[0]), sha1}, Object.assign(cfg, {accepted: [US_REDUMP.track1]}));
    if (crc13 !== US_REDUMP.track13.crc32) {
      const problem = checkAs('us', null, {name: 'U.S. tracks', size: total, head: await headOf(t[0]), sha1: crc13}, cfg);
      problem.detail = `Your track 13 has CRC32 ${crc13}. All 35 tracks have the right sizes, so this is likely the RE125 pressing (Redump disc 24557 or 29653), which differs in track 13. The patcher needs the disc 29188 pressing, track 13 CRC32 ${US_REDUMP.track13.crc32}. ` + problem.detail.slice(problem.detail.indexOf('It needs'));
      return problem;
    }
    return null;
  }
  // Runs before splitUS and the per-file hash checks. Reads 64 KiB per file and
  // hashes only CUE sheets and full-size Saturn images.
  async function diagnose(data, selected, release) {
    RELEASE = release;
    const byRole = {jp: [], us: [], bios: []};
    for (const item of selected) {
      const file = item.file || item, r = item.file ? item.role : undefined;
      const head = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
      const input = {name: file.name, size: file.size, head};
      const format = checkAs(r, null, input);
      if (format) raise(format);
      const sniffed = PE.sniff(head, file.name);
      if (sniffed.id === 'saturn') {
        if (file.size === release.binBytes) {
          const done = checkAs(r, null, Object.assign(input, {sha256: await sha256(file)}));
          if (done && done.code === 'ALREADY_PATCHED') raise(done);
        }
        raise(own('SATURN_IMAGE', 'That\'s a Sega Saturn image, not a Sega CD disc.', 'Saturn builds of this port, any version, can\'t be patched again.', 'Pick your original Sega CD BIN and CUE files.'));
      }
      if (ext(file.name) === 'cue' && file.size < 65536) {
        const done = checkAs(r, null, Object.assign(input, {sha256: await sha256(file)}));
        if (done && done.code === 'ALREADY_PATCHED') raise(done);
      }
      if (!byRole[r]) continue;
      if (r !== 'bios' && !['bin', 'cue'].includes(ext(file.name))) raise(own('NOT_BIN_CUE', `That's a .${ext(file.name) || 'unknown'} file.`, `${ROLE_NAME[r]} needs a BIN/CUE set: one CUE plus 35 BIN tracks.`, 'Pick the CUE and BIN files. ' + disc(r)[1]));
      if (REGION[r]) {
        const named = NAME_REGION.find(([re]) => re.test(file.name));
        const region = segaRegion(head);
        const hid = region && !region.includes(REGION[r]) ? region[0] : named && named[1] !== REGION[r] ? named[1] : '';
        if (hid) { const wrong = checkAs(r, null, Object.assign(input, {headerId: hid})); if (wrong) raise(wrong); }
      }
      if (r === 'us' && redumpActive(data) && /\(Track 0?1\)\.bin$/i.test(file.name) && file.size !== US_REDUMP.track1.bytes) {
        const t1 = checkAs('us', null, input, Object.assign(usRedumpConfig(), {accepted: [US_REDUMP.track1]}));
        if (t1) raise(t1);
      }
      byRole[r].push(file);
    }
    for (const r of ['jp', 'us']) {
      const files = byRole[r];
      if (!files.length) continue;
      const bins = files.filter(f => ext(f.name) === 'bin'), cues = files.filter(f => ext(f.name) === 'cue');
      if (!bins.length && cues.length) {
        PE.configure({extensions: []});
        const sheet = PE.check({name: cues[0].name, size: cues[0].size, head: new Uint8Array(await cues[0].slice(0, 4096).arrayBuffer()), headerId: ''});
        raise(sheet && sheet.code === 'SHEET_ONLY' ? sheet : own('SHEET_ONLY', 'That\'s only the CUE sheet.', disc(r)[1], 'Pick it together with every BIN file it lists.'));
      }
      const expected = data.sources.filter(s => s.role === r).map(s => s.name);
      if (!expected.length) continue;
      const known = new Set(expected);
      const tracks = bins.filter(f => TRACK.test(f.name));
      if (bins.length === 1 && !known.has(bins[0].name) && !tracks.length) {
        const pinned = data.sources.find(s => s.role === 'us' && s.name === 'sonic.bin');
        const chd = r === 'us' && pinned && bins[0].size === pinned.bytes;
        raise(own('SINGLE_BIN', 'That\'s a single-BIN image.', r === 'us'
          ? 'The page takes the 35-track BIN/CUE set, or the exact single-BIN layout named sonic.bin and sonic.cue.'
          : 'The page takes the 35-track BIN/CUE set with its original file names.',
        chd ? 'Its size matches the single-BIN layout. Name the files sonic.bin and sonic.cue (`chdman extractcd -i game.chd -o sonic.cue -ob sonic.bin` does that), then pick both.' : disc(r)[1]),
        expected.length ? `Missing original file from ${disc(r)[0]}: ${expected[0]}. ${disc(r)[1]}` : '');
      }
      if (r === 'us') {
        if (bins.some(f => f.name.toLowerCase() === 'sonic.bin') && !cues.some(f => f.name === 'sonic.cue'))
          raise(own('MISSING_CUE', 'The CUE sheet is missing.', 'sonic.bin needs its sonic.cue next to it.', 'Pick sonic.bin and sonic.cue together.'));
        continue;
      }
      const have = new Set(files.map(f => f.name));
      const missing = expected.filter(n => !have.has(n));
      if (!missing.length) continue;
      if (missing.length === 1 && ext(missing[0]) === 'cue')
        raise(own('MISSING_CUE', 'The CUE sheet is missing.', `${ROLE_NAME[r]} needs ${missing[0]} next to its BIN tracks.`, disc(r)[1]), `Missing original file from ${disc(r)[0]}: ${missing[0]}. ${disc(r)[1]}`);
      const numbers = missing.map(n => (TRACK.exec(n) || [])[1]).filter(Boolean).map(Number);
      const renamed = files.filter(f => !known.has(f.name)).length;
      const problem = numbers.length === missing.length ? missingTracks(ROLE_NAME[r], numbers, disc(r)[1])
        : own('MISSING_FILES', `${missing.length} ${missing.length === 1 ? 'file is' : 'files are'} missing from ${ROLE_NAME[r]}.`, `Missing: ${missing.slice(0, 3).join(', ')}${missing.length > 3 ? ` and ${missing.length - 3} more` : ''}.`, disc(r)[1]);
      if (renamed) problem.detail += ` ${renamed} of your files ${renamed === 1 ? 'has' : 'have'} other names. Keep the original file names.`;
      raise(problem, `Missing original file from ${disc(r)[0]}: ${missing[0]}. ${disc(r)[1]}`);
    }
  }
  // Turn anything the worker catches into a plain, cloneable catalog object.
  function describe(error, ctx) {
    const plain = e => ({code: e.code, title: e.title, detail: e.detail, next: e.next, help: e.help || '', diagnostic: e.diagnostic || '', warning: !!e.warning});
    if (error && error.code && error.title && error.next) return {message: error.message || `${error.title} ${error.detail}`, error: plain(error)};
    const text = String((error && error.message) || error || '');
    let e;
    if (!PE) return {message: text || 'The patch could not be completed.', error: null};
    // Chrome reports a failed WebAssembly.Memory grow as "could not allocate memory",
    // which the catalog's isOutOfMemory() does not match yet.
    const oom = x => x && (PE.isOutOfMemory(x) || /could not allocate memory/i.test(String(x.message || x)));
    const asOom = x => PE.isOutOfMemory(x) ? PE.fromException(x, ctx) : PE.fromException(new RangeError('Out of memory: ' + String(x.message || x)), ctx);
    if (oom(error)) e = asOom(error);
    else if (error && error.stage === 'runtime' && oom(error.cause)) e = asOom(error.cause);
    else if (/required patcher file is unavailable|Failed to fetch|NetworkError|Load failed/i.test(text))
      e = own('NETWORK', 'A patcher file didn\'t download.', 'The page fetches pinned tool and reference files from this site and from GitHub. One of them didn\'t arrive.', 'Check your connection, turn off blockers for this page and raw.githubusercontent.com, then reload and try again.');
    else if (error && error.stage === 'runtime') {
      const b = PE.browserCheck();
      e = b && b.code === 'BROWSER_UNSUPPORTED' ? b
        : /CompileError|LinkError|WebAssembly/.test(String(error.cause && (error.cause.name + error.cause.message)))
          ? own('BROWSER_UNSUPPORTED', 'This browser can\'t run the patcher.', 'The Python runtime (WebAssembly) didn\'t start.', 'Use current desktop Chrome on a 64-bit computer.')
          : PE.fromException(error, ctx);
    } else e = PE.fromException(error, ctx);
    return {message: e.code === 'UNEXPECTED' && text ? text : `${e.title} ${e.detail}`, error: plain(e)};
  }
  async function sha256(blob) {
    const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    return Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
  }
  const hex = digest => Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
  // The BIOS is matched by size and SHA-256 under any filename. Some dumps
  // store each 16-bit word with its two bytes swapped. A size match with a
  // hash miss is swapped in memory and checked once more. Only the pinned
  // revision passes either check.
  async function matchBios(file, expected) {
    const pinned = {label: 'Sega CD Model 2 U.S. BIOS v2.00W', bytes: expected.bytes, sha256: expected.sha256};
    if (file.size !== expected.bytes) raise(checkAs('bios', pinned, {name: file.name, size: file.size, head: await headOf(file)}) || own('TOO_SMALL', 'Wrong BIOS size.', '', DISC.bios[1]), `Wrong size: the selected BIOS is not ${expected.bytes.toLocaleString('en-US')} bytes. ${DISC.bios[1]} ${BIOS_UNSUPPORTED}`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const first = hex(await crypto.subtle.digest('SHA-256', bytes));
    if (first !== expected.sha256) {
      for (let i = 0; i + 1 < bytes.length; i += 2) { const x = bytes[i]; bytes[i] = bytes[i + 1]; bytes[i + 1] = x; }
      if (hex(await crypto.subtle.digest('SHA-256', bytes)) !== expected.sha256) {
        const problem = checkAs('bios', pinned, {name: file.name, size: file.size, head: bytes.subarray(0, 65536), sha256: first});
        if (problem) problem.detail += ` ${BIOS_UNSUPPORTED}`;
        raise(problem || own('CHECKSUM_MISMATCH', 'Wrong BIOS.', BIOS_UNSUPPORTED, DISC.bios[1]), `Checksum failed: the selected BIOS is not the Sega CD Model 2 U.S. BIOS v2.00W. ${BIOS_UNSUPPORTED} No output was prepared.`);
      }
    }
    return new File([bytes], expected.name);
  }
  async function inspect(bundle, release) {
    if (!bundle || bundle.size < 12) fail('Choose a complete .scsp patch bundle.');
    const prefix = new Uint8Array(await bundle.slice(0, 12).arrayBuffer());
    if (new TextDecoder().decode(prefix.slice(0, 8)) !== MAGIC) fail('This is not a Sonic CD Saturn patch bundle.');
    const length = new DataView(prefix.buffer).getUint32(8, true);
    if (!length || length > 16 * 1024 * 1024 || length + 12 > bundle.size) fail('The patch header is truncated or too large.');
    let data;
    try { data = JSON.parse(await bundle.slice(12, length + 12).text()); }
    catch { fail('The patch header is damaged.'); }
    if (![1, 2].includes(data?.format) || data.version !== release.version || !Array.isArray(data.sources) || !data.sources.length || data.sources.length > 128 || !Array.isArray(data.ops) || !data.ops.length || data.ops.length > 400000) fail('The patch format or release is unsupported.');
    const target = data.target;
    if (!target || target.bytes !== release.binBytes || target.sha256 !== release.binSha256 || target.cue_sha256 !== release.cueSha256 || typeof target.cue !== 'string' || target.cue.length > 16384) fail(`This bundle does not produce the accepted ${release.version} release.`);
    if (await sha256(new Blob([target.cue])) !== release.cueSha256) fail('The output CUE checksum failed.');
    const names = new Set();
    for (const source of data.sources) {
      const key = `${source?.role || ''}:${source?.name}`;
      if (!source || !name(source.name) || !role(source.role) || names.has(key) || !integer(source.bytes) || !source.bytes || source.bytes > 2 ** 31 || !hash(source.sha256)) fail('The patch has an invalid or repeated source file.');
      names.add(key);
    }
    const derived = new Map();
    if (data.format === 2) {
      if (!Array.isArray(data.derivations) || !data.derivations.length || data.derivations.length > 20000) fail('The derivation manifest is invalid.');
      for (const file of data.derivations) {
        if (!file || !relative(file.name) || derived.has(file.name) || !integer(file.bytes) || !file.bytes || !hash(file.sha256)) fail('The derivation manifest contains an invalid file.');
        derived.set(file.name, file);
      }
    }
    const payload = 12 + length;
    let total = 0;
    for (const op of data.ops) {
      if (!op || !integer(op.offset) || !integer(op.length) || !op.length) fail('The patch has an invalid range.');
      let limit;
      if (op.kind === 'source') {
        if (!integer(op.index) || op.index >= data.sources.length) fail('The patch refers to a missing source.');
        limit = data.sources[op.index].bytes;
      } else if (op.kind === 'literal') limit = bundle.size - payload;
      else if (op.kind === 'derive' && data.format === 2 && derived.has(op.file)) limit = derived.get(op.file).bytes;
      else fail('The patch has an unsupported operation.');
      if (!integer(op.offset + op.length) || op.offset + op.length > limit) fail('The patch range exceeds its file.');
      total += op.length;
      if (!integer(total) || total > release.binBytes) fail('The patch output is too large.');
    }
    if (total !== release.binBytes) fail('The patch output is incomplete.');
    return {data, payload};
  }
  async function apply(bundle, files, release, progress = () => {}, pipeline) {
    progress('Reading the patch bundle.', 1);
    const {data, payload} = await inspect(bundle, release);
    const byName = new Map(), biosFiles = [];
    await diagnose(data, Array.from(files), release);
    files = splitUS(Array.from(files));
    for (const selected of files) {
      const file = selected.file || selected, selectedRole = selected.file ? selected.role : undefined;
      if (!role(selectedRole)) fail('An input has an unsupported disc role.');
      const key = `${selectedRole || ''}:${file.name}`;
      if (selectedRole === 'bios') { biosFiles.push(file); continue; }
      if (byName.has(key)) fail('Two selected files have the same name. Choose one original disc folder.');
      byName.set(key, file);
    }
    const sources = [];
    for (let i = 0; i < data.sources.length; i++) {
      const expected = data.sources[i];
      if (expected.role === 'bios') {
        if (biosFiles.length > 1) raise(own('EXTRA_FILES', 'Pick one BIOS file only.', `You picked ${biosFiles.length}.`, DISC.bios[1]), `Select one BIOS file only. ${DISC.bios[1]}`);
        if (!biosFiles.length) raise(own('MISSING_FILES', 'The BIOS is missing.', 'No file was picked for the BIOS.', DISC.bios[1]), `Missing original file: ${DISC.bios[0]}. ${DISC.bios[1]}`);
        progress(`Verifying original file ${i + 1} of ${data.sources.length}.`, 5 + 55 * i / data.sources.length);
        sources.push(await matchBios(biosFiles[0], expected));
        continue;
      }
      const file = byName.get(`${expected.role || ''}:${expected.name}`);
      const where = `${expected.name} from ${disc(expected.role)[0]}`;
      const pinned = {label: file && file.joined ? `${expected.name} (your 35 U.S. tracks, joined)` : expected.name, name: expected.name, bytes: expected.bytes, sha256: expected.sha256};
      if (!file) raise(own('MISSING_FILES', `${expected.name} is missing.`, `${ROLE_NAME[expected.role] || 'The disc'} needs it.`, disc(expected.role)[1]), `Missing original file from ${disc(expected.role)[0]}: ${expected.name}. ${disc(expected.role)[1]}`);
      const tracksOf = kind => file.joined && redumpActive(data) ? usTracksProblem(file.tracks, kind) : null;
      if (file.size !== expected.bytes) raise((await tracksOf('size')) || checkAs(expected.role, pinned, {name: file.name, size: file.size, head: await headOf(file)}) || own('TOO_SMALL', 'Wrong size.', where, disc(expected.role)[1]), `Wrong size: ${where}. ${disc(expected.role)[1]}`);
      progress(`Verifying original file ${i + 1} of ${data.sources.length}.`, 5 + 55 * i / data.sources.length);
      const actual = await sha256(file);
      if (actual !== expected.sha256) raise((await tracksOf('checksum')) || checkAs(expected.role, pinned, {name: file.name, size: file.size, head: await headOf(file), sha256: actual}) || own('CHECKSUM_MISMATCH', 'Right size, wrong checksum.', where, disc(expected.role)[1]), `Checksum failed: ${where}. ${disc(expected.role)[1]} No output was prepared.`);
      sources.push(file);
    }
    const derived = new Map();
    if (data.format === 2) {
      if (typeof pipeline !== 'function') fail('This recipe requires the verified conversion pipeline.');
      const produced = await pipeline(data, sources, progress);
      if (!(produced instanceof Map)) fail('The conversion pipeline returned an invalid result.');
      for (const expected of data.derivations) {
        const file = produced.get(expected.name);
        if (!(file instanceof Blob) || file.size !== expected.bytes) fail(`Derived file size failed: ${expected.name}.`);
        if (await sha256(file) !== expected.sha256) fail(`Derived file checksum failed: ${expected.name}.`);
        derived.set(expected.name, file);
      }
    }
    progress('Building the Saturn BIN from local files.', 65);
    const parts = data.ops.map(op => op.kind === 'source'
      ? sources[op.index].slice(op.offset, op.offset + op.length)
      : op.kind === 'derive' ? derived.get(op.file).slice(op.offset, op.offset + op.length)
        : bundle.slice(payload + op.offset, payload + op.offset + op.length));
    const bin = new Blob(parts, {type: 'application/octet-stream'});
    progress('Verifying the complete Saturn BIN. This can take a minute.', 85);
    const actual = await sha256(bin);
    if (actual !== release.binSha256) fail('Output checksum failed. The patch bundle is damaged. No downloads were prepared.');
    const receipt = {
      format: data.format, utility: 'Sonic CD Saturn Easy Patcher', version: release.version,
      status: 'verified', bin: {name: release.binName, bytes: bin.size, sha256: actual},
      cue: {name: release.cueName, sha256: release.cueSha256},
      sources: data.sources.map(({name, bytes, sha256}) => ({name, bytes, sha256})),
      hardware_tested: false, processing: 'Local browser. No uploads.'
    };
    progress('Verified. Save both game files in the same SAROO folder.', 100);
    return {bin, cue: new Blob([data.target.cue], {type: 'text/plain'}), receipt};
  }
  return {inspect, apply, sha256, splitUS, diagnose, describe, crc32, US_REDUMP};
})();
if (typeof module !== 'undefined') module.exports = SonicPatch;
