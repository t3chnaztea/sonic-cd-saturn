/* Host side of tools/test_fmv_lz.py: rebuild the format 1 movie from a format 2
 * file with the player's own in-place decoder (src/fmv_lz.h).
 *   fmv_lz_host <in.FMV> <out.FMV1> <budget>
 * Each packet's g graphics sectors go to the end of one buffer the size of the
 * raw graphics, as src/fmv_saturn.c transfers them, and decode there in steps
 * of at most <budget> output bytes. Exit 0 on success. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "../src/fmv_lz.h"

#define SECTOR 2048u
#define LZ_COUNTS 1152u

static uint32_t be32(const uint8_t *p) { return (uint32_t)p[0] << 24 | (uint32_t)p[1] << 16 | (uint32_t)p[2] << 8 | p[3]; }
static uint16_t be16(const uint8_t *p) { return (uint16_t)(p[0] << 8 | p[1]); }

int main(int argc, char **argv)
{
    if (argc != 4)
        return 2;
    FILE *f = fopen(argv[1], "rb");
    if (!f)
        return 2;
    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    fseek(f, 0, SEEK_SET);
    uint8_t *in = malloc((size_t)size);
    if (!in || fread(in, 1, (size_t)size, f) != (size_t)size)
        return 2;
    fclose(f);
    uint32_t budget = (uint32_t)strtoul(argv[3], NULL, 0);
    if (memcmp(in, "SFMV", 4) || be16(in + 4) != 2)
        return 3;
    unsigned kind = be16(in + 6);
    uint32_t packets = be32(in + 8), header_sectors = be32(in + 12);
    unsigned psec = kind == 2 ? 5u : 75u, pcm = kind == 2 ? 0u : 16u, full = psec - pcm;
    FILE *o = fopen(argv[2], "wb");
    if (!o)
        return 2;
    uint8_t head[SECTOR];
    memcpy(head, in, SECTOR);
    head[4] = 0;
    head[5] = 1;
    memset(head + LZ_COUNTS, 0, SECTOR - LZ_COUNTS);
    fwrite(head, 1, SECTOR, o);
    fwrite(in + SECTOR, 1, (header_sectors - 1) * SECTOR, o);
    uint8_t *buf = malloc(full * SECTOR);
    size_t at = (size_t)header_sectors * SECTOR;
    unsigned long steps = 0, max_steps = 0;
    for (uint32_t p = 0; p < packets; p++) {
        unsigned g = in[LZ_COUNTS + p];
        if (!g || g > full || at + (pcm + g) * SECTOR > (size_t)size)
            return 4;
        fwrite(in + at, 1, pcm * SECTOR, o);
        at += pcm * SECTOR;
        /* Stale bytes from the previous packet, as in the player's buffer. */
        memset(buf, 0xA5, full * SECTOR);
        memcpy(buf + (full - g) * SECTOR, in + at, g * SECTOR);
        at += g * SECTOR;
        if (g < full) {
            fmv_lz_t z;
            fmv_lz_begin(&z, buf, full * SECTOR, (full - g) * SECTOR);
            int r;
            unsigned long n = 0;
            while (!(r = fmv_lz_step(&z, budget)))
                n++;
            if (r < 0) {
                fprintf(stderr, "packet %u: corrupt stream\n", p);
                return 5;
            }
            steps += n + 1;
            if (n + 1 > max_steps)
                max_steps = n + 1;
        }
        fwrite(buf, 1, full * SECTOR, o);
    }
    if (at != (size_t)size)
        return 6;
    fclose(o);
    printf("packets %u steps %lu max_steps %lu\n", packets, steps, max_steps);
    return 0;
}
