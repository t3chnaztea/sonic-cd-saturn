# V0.085 prerelease

Console acceptance is pending. This sound-effect fix prerelease passed software validation.

## Wrong sound effects (GitHub issue #4)

- A fully charged spin dash or peel-out no longer plays the special stage
  warp. The original caps the charge (45 frames for the spin dash, 30 for the
  peel-out) without a sound. Since the first commit, the port played native
  request 200 (FM `$C8`, the warp) when the charge reached its cap.
- An extra life now says "Yes" instead of "I'm outta here". The original
  awards a life with `sub_sync(122)` (RING.C, ITEM.C, SCORE.C), which plays
  PCM `$B5` (PCMS_YES). The port sent request 180 for an extra life, and the
  audio tools captured 180 from PCM `$B4` (PCMS_GIVEUP), the same voice as the
  idle "bye" (121).
- The Wacky Workbench bounce platform and the Quartz Quadrant, Wacky Workbench
  and Metallic Madness bosses request 180. In the original that's FM `$B4`.
  They played the "I'm outta here" voice too. Request 180 is now captured
  from FM `$B4`.
- The sound test's "Yes" voice entry (request 122) was silent. It now plays.

Sound effects come from the U.S. disc. The Japanese disc supplies only music,
so the bug and the fix are the same whichever soundtrack you use.

## Validation

Regression test: `tools/test_sound_ids.py` (in fast and full QA). It runs the real `src/player.c` and records every sound request. V0.084's player.c fails it (mask 31: 156, 200, 145 on each charge; 180 for each life). V0.085 passes (156, 145; 122).
Sample table: 121, 122 and 180 are resident and have three different hashes.
Sound RAM: all five zone banks fit. The largest ends 16,416 bytes under the RAM end.
Emulator (Beetle Saturn, sample match by normalized cross-correlation): after a full spin dash charge, the wind-up (156, 0.845) and the release (145, 0.860) match. The warp (200) scores 0.122; V0.084 scored 0.851. In the big ring test run, the extra life matches "Yes" (122, 0.513). "I'm outta here" (121) scores 0.129; V0.084 scored 0.672.
Full regression: passed all 218 checks with zero failures (217 from V0.084 plus the new sound-id test). 64 results were reused from the same disc's first run, which stopped at check 188 on a work-tree path guard. Disc BIN 85ce3c98….
The zone and special-stage matrix passed all 347 windows. It reused no results.
These are 100% of the declared release inventories, not 100% of possible game paths.
Actual Chrome conversion: passed. Downloaded BIN/CUE match the candidate hashes. Site audit: zero unexplained matches.

## Console check

Charge a spin dash and a peel-out to full. Nothing should play between the
wind-up and the release. Collect 100 rings and break a 1-up monitor. Sonic
should say "Yes". Ride a Wacky Workbench bounce platform and fight the
Quartz Quadrant, Wacky Workbench and Metallic Madness bosses. They should
play a sound effect, not a voice.

Only source and audited patcher materials may be published. No game image,
BIOS, extracted art or audio is included.

## Tested output hashes

Build label: `V0.085 / 20261208`. These identify the software-tested candidate.

- BIN: `85ce3c98266b409fd66c62056dfa6e6c30893750bf1b21c64f48cfc761219b3d`
- CUE: `bf6671edc1bd23c5a34ffed8ee46df38a0328fef1fb3789ae5d4113e415e8b43`
- ISO: `0948465f2662bcf236e75244beca966f5882dde0eb4bf48d65d0aaf3f564f949`

The soundtrack remains Japanese. U.S. soundtrack selection is deferred.
