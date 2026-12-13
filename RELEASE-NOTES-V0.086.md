# V0.086 prerelease

The V0.085 full playthrough on a Japanese Saturn with SAROO revealed a loss of Time Stones and several stage-specific faults. Thanks to gooper1233 for playing through all seven zones and documenting the failures. [Hardware report and screenshots](https://github.com/t3chnaztea/sonic-cd-saturn/issues/5)

The special-stage handoff now preserves collected stones while the game reloads zone graphics. In Saturn emulation, a failed stage preserved four stones. Winning stages five and seven preserved five and seven stones respectively. A cold Continue restored each winning save. The fifth-stage results showed all five stones. Stage 5 and stage 7 kept both side borders black during gameplay. The seventh-stage results displayed “GOT THEM ALL!!” and all seven stone icons. That part of the screen matched the original game pixel for pixel. A separate Continue from Metallic Madness with all seven stones played the good ending, showed the credits and returned to the title.

Zone title cards now draw the blue panel behind the text. A Tidal Tempest capture matched all 1,476 pixels where the text crosses the panel. The good-future results now show the whole act number. The corrected sprites restore 55 pixels of the 2 and 60 pixels of the 3.

Palmtree Panic restores the swinging platform in every era and the crumbled blue generator in the Present. All three parts of the platform matched the original graphics in each era.

Collision Chaos restores Amy’s captive poses, the shattered glass graphics, and Eggman’s escaping vehicle. Tidal Tempest restores the rotating platform palette, submerged generator, spike-ball chain end, and geyser colors. Underwater time travel now clears the water effect during the warp and restores it on arrival. A controller replay started the warp 412 pixels below the surface. Stardust Speedway restores Amy’s finish-line graphics. Emulation confirmed Metal Sonic’s charge, forward attack, lightning and closing race door sounds. Metallic Madness restores the swinging-ball enemy graphics and seesaw ball colors.

Wacky Workbench uses the original animation for the bobsled launcher. During the boss fight, the electricity on the second and third floors now switches off as it does on the original disc. The escape shows the wrecked machine and Eggman running away. Both future versions completed the four-hit fight and capsule sequence in emulation. Sound-chip traces and stereo recordings confirmed the electric hazard buzz, the ice sound on landing and the bouncy floor sound.

Sonic now fades to black before a restart with lives remaining. The game fades in at the new spawn. A forced fall in Saturn emulation showed 22 steps in each direction and consumed one life.

The original Stardust Speedway Act 3 level-select programs also permit the good future during the race. In the original game the good-future selection played CD tracks 19, 24 and 19. The bad-future selection played tracks 20, 24 and 20. The Saturn build showed the corresponding scenery in each era and followed both music sequences.

The dark dots visible in the sampled movie frames also appear on the original disc. One opening frame and three good-ending frames matched all 114,688 source pixels.

Quiet sound effects now use more of the Saturn’s 8-bit sample range. Playback compensates for the gain. The browser converter produced the same 67 packed effects as the native build. Metallic Madness now plays distinct shrink and enlarge beam sounds. Both matched recordings from the original sound driver. A boss fight also confirmed the spinning blades, stomp, attack and damage sounds.

Beetle Saturn and host QA passed 218 checks, including 347 zone and special-stage test windows. The Chrome patcher produced the same BIN and CUE as the native build. The console report covers V0.085. Hardware retesting of V0.086 is pending. [Saturn retest checklist](HARDWARE-ACCEPTANCE.md#v0086-console-checklist)

## Build hashes

- BIN SHA-256 `e5e1e97432d8254b858deee908eb7c8e15988aa5fbaf03b8ae5b2718897f1d7c`
- CUE SHA-256 `694fac26cfa04970133078e49bf9de16f9f31ce32b14d123f4faef64edfc361b`
- ISO SHA-256 `8d5494316f67f45440908360b9295a04ef561847bfd1520c9e4fa68f648b0fee`
