#!/usr/bin/env python3
"""Issue #4: wrong sound effects for a full charge and an extra life.

1. Host: the real src/player.c sends no request when a spindash or peelout
   charge reaches its cap (Sonic/Main.asm .NormalMode clamps silently), and
   sends 122 for every extra life (RING.C, ITEM.C, SCORE.C sub_sync(122)).
2. Table: native 122 is captured from PCMS_YES, 121 from PCMS_GIVEUP and
   180 from FM_B4 (scddisasm ID tables), and the three prepared samples differ.
"""
import hashlib, json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'build/sound-ids'


def rs_ids(path):
    """Map each rs.b label after `rsset start` to its ID."""
    ids, value = {}, None
    for line in path.read_text().splitlines():
        if m := re.match(r'\s*rsset\s+\$([0-9A-Fa-f]+)', line):
            value = int(m[1], 16); continue
        if value is None: continue
        if m := re.match(r'(\w*)\s+rs\.([bw])\s+(\$?[0-9A-Fa-f]+)', line):
            if m[1]: ids[m[1]] = value
            count = m[3]
            value += int(count[1:], 16) if count.startswith('$') else int(count)
    return ids


def main():
    sound = ROOT / '.deps/scddisasm/src/Sound Drivers'
    pcm = rs_ids(sound / 'PCM/_Sound IDs.inc')
    fm = rs_ids(sound / 'FM/_Sound IDs.inc')
    assert (pcm['PCMS_GIVEUP'], pcm['PCMS_YES'], fm['FM_B4'], fm['FM_SSWARP']) == (0xB4, 0xB5, 0xB4, 0xC8)

    capture = (ROOT / 'tools/capture_retail_audio.py').read_text()
    voices = dict((int(b), int(a)) for a, b in re.findall(r'\((\d+),(\d+)\)', capture.split("if sys.argv[1]=='voices':")[1].split('lib.retro_deinit')[0]))
    assert voices.get(122) == pcm['PCMS_YES'], voices
    assert 180 not in voices, 'native 180 is FM $B4, never a PCM voice'
    fm_list = capture.split("if sys.argv[1]=='fm':")[1].split('else:')[0]
    assert re.search(r'\b180\b', fm_list), 'FM $B4 (180) is not captured'
    prepare = (ROOT / 'tools/prepare_audio.py').read_text()
    # 121 (bye_chk, sub_sync(121)) is PCMS_GIVEUP from SNCBNK3B.
    assert re.search(r"WORK/'fx121','(\d+)'", prepare)[1] == str(pcm['PCMS_GIVEUP'])

    report = json.loads((ROOT / 'build/feedback-source.json').read_text())
    samples = {s['id']: s for s in report['samples'] if s['name'] != 'spike-fm'}
    for request in (121, 122, 180):
        assert samples[request]['banks'] == ['SFX.PCM'], samples[request]
    shas = {r: samples[r]['sha256'] for r in (121, 122, 180)}
    assert len(set(shas.values())) == 3, shas
    inc = (ROOT / 'assets/generated/feedback.inc').read_text()
    resident = [int(x) for x in re.search(r'effect_requests\[\]=\{([^}]*)\}', inc)[1].split(',')]
    assert 122 in resident and 180 in resident and 121 in resident

    subprocess.run([sys.executable, 'tools/prepare_probe.py'], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    subprocess.run([sys.executable, 'tools/prepare_player.py'], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    OUT.mkdir(parents=True, exist_ok=True)
    flags = ['-std=gnu11', '-O1', '-g', '-fsigned-char', '-fwrapv', '-fno-strict-aliasing', '-Wno-parentheses',
             '-Wno-unused-value', '-Isrc', '-Iassets/generated', '-DR1', '-DR11A', '-Ibuild/probe-source']
    sources = ['tools/sound_ids_test.c', 'tools/player_slot_model.c', 'src/act.c', 'src/player.c', 'src/sonic_animation.c',
               'src/stage.c', 'src/player_replay.c', 'src/objects.c', 'src/camera_v.c'] + \
              [f'build/probe-source/{n}.c' for n in ('interaction', 'player', 'dircol', 'fcol', 'etc', 'equ', 'movement')]
    subprocess.run(['clang', *flags, *sources, '-o', str(OUT / 'test')], cwd=ROOT, check=True)
    run = subprocess.run([str(OUT / 'test')], cwd=ROOT, capture_output=True, text=True)
    print(run.stdout, end='')
    result = {'passed': run.returncode == 0, 'host': run.stdout.splitlines(), 'samples': shas,
              'ids': {'PCMS_GIVEUP': pcm['PCMS_GIVEUP'], 'PCMS_YES': pcm['PCMS_YES'], 'FM_B4': fm['FM_B4'], 'FM_SSWARP': fm['FM_SSWARP']},
              'limits': 'Host player.c and the generated sample table; Saturn playback is covered by the emulator audio gates.'}
    (OUT / 'report.json').write_text(json.dumps(result, indent=2) + '\n')
    if run.returncode:
        print('FAIL: sound ids', run.stderr); return 1
    print('PASS: sound ids (charge cap silent, extra life = PCMS_YES, 180 = FM_B4)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
