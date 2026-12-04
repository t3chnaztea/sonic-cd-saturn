#!/usr/bin/env python3
"""Gate: every format 2 movie in cd/ decodes, in place and with the player's own
decoder (src/fmv_lz.h, built natively from tools/fmv_lz_host.c), to the format 1
bytes tools/fmv_convert.py makes from the same STM streams, at several step budgets.
--reference DIR also compares those bytes with an earlier release's format 1 files
(for V0.084: the V0.083 movies). The disc ring cap itself is tools/check_ring_cap.py."""
import argparse
import hashlib
import json
import os
import pathlib
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import fmv_convert as fc  # noqa: E402

NAMES = [dst for _, dst, _, _ in fc.STREAMS]
BUDGETS = [512, 997, 65536]   # 512: the player's FMV_LZ_CHUNK


def raw_from_sources():
    src = fc.SRC
    info = json.loads((src / 'manifest.json').read_text())
    mmd, ptest = (src / 'ENDING.MMD').read_bytes(), (src / 'PTEST.MMD').read_bytes()
    out = {}
    for name, dst, kind, ending_id in fc.STREAMS:
        stm = (src / name).read_bytes()
        assert hashlib.sha256(stm).hexdigest() == info['streams'][name]['sha256'], name
        out[dst] = (fc.convert_mute(stm, ptest) if kind == 2 else fc.convert(stm, kind, ending_id, mmd))[0]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--reference', type=pathlib.Path, help='directory with an earlier release\'s format 1 .FMV files')
    args = ap.parse_args()
    raw = raw_from_sources()
    report = {}
    with tempfile.TemporaryDirectory(dir=ROOT / 'build') as tmp:
        tmp = pathlib.Path(tmp)
        exe = tmp / 'fmv_lz_host'
        subprocess.run([os.environ.get('CC', 'cc'), '-O2', '-Wall', '-Wextra', '-Werror', '-o', str(exe),
                        str(ROOT / 'tools/fmv_lz_host.c')], check=True)
        for name in NAMES:
            v2 = ROOT / 'cd' / name
            data = v2.read_bytes()
            assert data[4:6] == b'\0\2', f'{name}: not format 2'
            if args.reference:
                ref = (args.reference / name).read_bytes()
                assert raw[name] == ref, f'{name}: format 1 bytes differ from the reference'
            for budget in BUDGETS:
                out = tmp / f'{name}.{budget}'
                r = subprocess.run([str(exe), str(v2), str(out), str(budget)], capture_output=True, text=True)
                assert r.returncode == 0, f'{name} budget {budget}: exit {r.returncode} {r.stderr.strip()}'
                assert out.read_bytes() == raw[name], f'{name} budget {budget}: decoded bytes differ'
            report[name] = {'format2_sectors': len(data) // fc.SECTOR, 'format1_sectors': len(raw[name]) // fc.SECTOR,
                            'format1_sha256': hashlib.sha256(raw[name]).hexdigest(), 'steps_8192': r.stdout.strip()}
    for name, v in report.items():
        print(f"{name}: {v['format1_sectors']} -> {v['format2_sectors']} sectors, decodes byte for byte")
    saved = sum(v['format1_sectors'] - v['format2_sectors'] for v in report.values())
    print(f'PASS: 4 movies decode in place to their format 1 bytes at budgets {BUDGETS}; {saved} sectors saved'
          + ('; format 1 matches the reference' if args.reference else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main())
