# V0.084 prerelease

Console acceptance is pending. This MiSTer compatibility prerelease passed software validation.

## MiSTer boot fix (GitHub issue #2)

V0.083 booted to the CD player on the MiSTer Saturn core. The Saturn CD block
firmware (1.05 and 1.06) checks the disc's security ring at FAD 299,300 plus
0 to 12 steps of 1,470 sectors. MiSTer, like other drives that serve an image,
returns ring data only past the end of the image. V0.083 ended at FAD 322,881,
past every ring read, so the check failed and the BIOS opened the CD player.

V0.084 compresses the movie graphics losslessly. The image now ends at
LBA 294,808 (FAD 294,958), 3,192 sectors under the 298,000 cap that
`tools/check_ring_cap.py` enforces. The data track shrinks from 50,697 to
22,774 sectors. All 41 CD-DA tracks are byte-identical to V0.083.

## Movie stream format 2

Each 75-sector movie packet keeps its 16 PCM sectors. Its 59 graphics sectors
become one LZ4-style block (`src/fmv_lz.h`). The pencil test's 5-sector banks
use the same block form. The player transfers each block to the end of the
packet's graphics buffer and decodes it in place, in 512-byte steps, until
13 ms after each field's V-blank so the field still ends on time.
The converter keeps a packet compressed only if that decode never overtakes
its input. No packet in the four movies needed the raw fallback.

| Movie | V0.083 sectors | V0.084 sectors |
| --- | ---: | ---: |
| OPN.FMV | 6,826 | 3,033 |
| GOODEND.FMV | 16,661 | 6,326 |
| BADEND.FMV | 16,511 | 6,006 |
| PTEST.FMV | 4,196 | 904 |

The player's own decoder rebuilds the V0.083 movie files byte for byte at
three step budgets (`tools/test_fmv_lz.py`). Playback pacing is unchanged:
the audio clock still drives it.

## Validation

Decode gate: format 2 rebuilds all four V0.083 movies byte for byte at step budgets 512, 997 and 65,536.
Ring cap: the image ends at LBA 294,808 (FAD 294,958), under the LBA 298,000 cap.
CD-DA: all 41 audio tracks are byte-identical to V0.083.
Movie routes: opening, both endings and the pencil test pass retail timing. Opening, gameplay and jump PCM captures are sample-identical to V0.083.
Ymir 0.4.1 with CD block LLE (1.05 and 1.06): V0.084 reaches the SEGA screen and the title. V0.083 opens the CD player.
SH-2 decode, opening in Ymir LLE: 75 packets, max 206 ms per packet, longest field call 14.2 ms, zero errors.
Full regression: passed all 217 checks with zero failures and no reused results. Disc BIN 23787536….
The zone and special-stage matrix passed all 347 windows. It reused no results.
These are 100% of the declared release inventories, not 100% of possible game paths.
Actual Chrome conversion: passed. Downloaded BIN/CUE match the candidate hashes. Site audit: zero unexplained matches.

## Console check

Boot V0.084 on a MiSTer Saturn core and on SAROO. Watch the opening movie,
both endings and the pencil test for picture, sound and pacing. Compare a
skip of the opening with a full play. Check that gameplay audio is intact
afterward.

Only source and audited patcher materials may be published. No game image,
BIOS, extracted art or audio is included.

## Tested output hashes

Build label: `V0.084 / 20261204`. These identify the software-tested candidate.

- BIN: `23787536c65952493b556e04f664ab57b3381149a2f11eab1673e912f057e52f`
- CUE: `43042998c6980ff5b5c6203ea395034d80882a2fed3786e064ee654c619e22e2`
- ISO: `d0d1364f54d56e8d790cadd5baf621db85dec9746e26ea3098378a3745738495`

The soundtrack remains Japanese. U.S. soundtrack selection is deferred.
