#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/cc1/mecasnc-original
python3 - <<'PY'
from pathlib import Path
import re
import sys
sys.path.insert(0, 'tools')
from retail_span import disc_span

# The PC reconstruction numbers Amy, heart and exhaust poses differently.
# Compile its actor logic against the animation scripts from the user's R31A disc.
def retail_script(text, name, offset, size, digest):
    script = disc_span('R31A__.MMD', offset, size, digest)
    initializer = ', '.join(str(value) for value in script)
    pattern = rf'(unsigned char {name}\[{size}\] = )\{{[^}}]*\}};'
    assert len(re.findall(pattern, text)) == 1, name
    return re.sub(pattern, lambda m: m[1] + '{' + initializer + '};', text)

source = Path('build/audit/source/src/R3')
out = Path('build/cc1/mecasnc-original')
text = (source / 'MECASNC.C').read_text()
text = retail_script(text, 'hover_pchg', 0xe06a, 3, '28fe961ff53c194d8c11274570896d781aad49e6530e1ea551cfd6f7761fbc9f')
text = retail_script(text, 'fire_pchg0', 0xe67a, 6, '63a8728fe0b8acdd0f0175c5e53e44d73f9ee9907a99e63d3aa0f45db67028d3')
# R31A heart3_init move.b immediate to the actor's pose field.
heart = disc_span('R31A__.MMD', 0xe5a6, 6, '18b4e27f9ae9b91c191a4d00917d5d825c0e2d6f9bed6301e602a7e81b3cc9a4')
old = 'pActwk->patno = 8; /* Line 1241,'
assert text.count(old) == 1
text = text.replace(old, f'pActwk->patno = {heart[3]}; /* Line 1241,')
maps = (source / 'MSNCCG.C').read_text()
maps = retail_script(maps, 'help_pchg', 0x3bf24, 5, '72ef50c57575576fb44eceb261e5378e741dbb1c9e3964bf261c7fd84f64f734')
maps = retail_script(maps, 'kiss_pchg', 0x3bf2a, 5, '74bbf78a3ced3861f45a53a56db8e272841db20703ddbf2f72c52969da65c452')
(out / 'maps.c').write_text(maps)
text=re.sub(r'\(\((unsigned short|short)\*\)(\w+)\)\[(\d+)\]',
            lambda m:f'(*({m[1]}*)((char*)({m[2]})->actfree+{2*int(m[3])-46}))',text)
text=re.sub(r'\(\(char\*\)(\w+)\)\[(\d+)\]',
            lambda m:f'(*((char*)({m[1]})->actfree+{int(m[2])-46}))',text)
Path('build/cc1/mecasnc-original/original.c').write_text(text)
PY
clang -x c -std=gnu11 -O1 -g -fsigned-char -fwrapv -fno-strict-aliasing \
    -Wno-parentheses -Wno-unused-value -Ibuild/probe-source -Ibuild/audit/source/src/R3 -Ibuild/audit/source/src \
    -c build/cc1/mecasnc-original/original.c -o build/cc1/mecasnc-original/original.o
clang -x c -std=gnu11 -O1 -g -fsigned-char -fwrapv -fno-strict-aliasing \
    -Wno-parentheses -Wno-unused-value -Ibuild/probe-source -Ibuild/audit/source/src/R3 -Ibuild/audit/source/src \
    -c build/cc1/mecasnc-original/maps.c -o build/cc1/mecasnc-original/maps.o
clang -std=gnu11 -O1 -g -fsigned-char -fwrapv -fno-strict-aliasing \
    -Wno-parentheses -Wno-unused-value -Isrc -Iassets/generated -Ibuild/probe-source \
    -DR1 -DR11A -fsanitize=address,undefined -fno-sanitize-recover=all \
    tools/cc_mecasnc_original_test.c build/cc1/mecasnc-original/{original,maps}.o \
    src/title_card.c src/player_replay.c src/world.c src/act.c src/player.c src/sonic_animation.c src/stage.c src/objects.c \
    build/probe-source/{interaction,player,dircol,fcol,etc,equ,movement}.c \
    -o build/cc1/mecasnc-original/test >build/cc1/mecasnc-original/build.log 2>&1
build/cc1/mecasnc-original/test | tee build/cc1/mecasnc-original/result.txt
