/* In-place, resumable decoder for the FMV graphics packets (stream format 2).
 *
 * tools/fmv_convert.py compresses each packet's graphics sectors with an LZ4
 * block (token: literal count << 4 | match length - 4, 255-extended; then the
 * literals; then a 16-bit little-endian offset and the match's extra length
 * bytes). Unlike LZ4, the stream may end with a match that reaches the end of
 * the output, and zero bytes pad the block's first sector in front of it (a
 * first token always has literals, so it is never 0). The compressed sectors are
 * transferred to the end of the packet's own graphics buffer and decoded
 * forward from its start: the converter proves for every packet that the
 * output never overtakes the input still to be read, and stores the packet
 * raw when it cannot. fmv_lz_step does at most `budget` output bytes per call
 * so a packet's decode spreads over several fields.
 *
 * Shared by src/fmv_saturn.c and the host gate tools/test_fmv_lz.py. */
#ifndef SCD_FMV_LZ_H
#define SCD_FMV_LZ_H

#include <stdint.h>
#include <string.h>

typedef struct {
    const uint8_t *in, *in_end;
    uint8_t *out, *out_base, *out_end;
    uint32_t lit, match, off;
    int state;   /* 0 token, 1 literals, 2 offset and extra length, 3 match */
    uint8_t token;
} fmv_lz_t;

static inline void fmv_lz_begin(fmv_lz_t *z, uint8_t *buf, uint32_t out_bytes, uint32_t in_at)
{
    z->out = z->out_base = buf;
    z->out_end = buf + out_bytes;
    z->in = buf + in_at;
    z->in_end = buf + out_bytes;
    while (z->in < z->in_end && !*z->in)
        z->in++;
    z->lit = z->match = z->off = 0;
    z->state = 0;
}

/* 1: the packet is decoded; 0: more to do; -1: corrupt stream. */
static inline int fmv_lz_step(fmv_lz_t *z, uint32_t budget)
{
    while (budget) {
        switch (z->state) {
        case 0: {
            if (z->out == z->out_end)
                return 1;
            if (z->in >= z->in_end)
                return -1;
            uint8_t t = *z->in++;
            uint32_t n = t >> 4;
            if (n == 15) {
                uint8_t b;
                do {
                    if (z->in >= z->in_end)
                        return -1;
                    b = *z->in++;
                    n += b;
                } while (b == 255);
            }
            z->token = t;
            z->lit = n;
            z->state = 1;
            break;
        }
        case 1: {
            uint32_t n = z->lit < budget ? z->lit : budget;
            if (n > (uint32_t)(z->in_end - z->in) || n > (uint32_t)(z->out_end - z->out) || z->out > z->in)
                return -1;
            memmove(z->out, z->in, n);
            z->out += n;
            z->in += n;
            z->lit -= n;
            budget -= n;
            if (!z->lit) {
                if (z->out == z->out_end)
                    return 1;
                z->state = 2;
            }
            break;
        }
        case 2: {
            if (z->in_end - z->in < 2)
                return -1;
            uint32_t off = (uint32_t)z->in[0] | (uint32_t)z->in[1] << 8;
            z->in += 2;
            uint32_t n = z->token & 15u;
            if (n == 15) {
                uint8_t b;
                do {
                    if (z->in >= z->in_end)
                        return -1;
                    b = *z->in++;
                    n += b;
                } while (b == 255);
            }
            n += 4;
            if (!off || off > (uint32_t)(z->out - z->out_base) || n > (uint32_t)(z->out_end - z->out))
                return -1;
            z->off = off;
            z->match = n;
            z->state = 3;
            break;
        }
        default: {
            uint32_t n = z->match < budget ? z->match : budget;
            if (z->out + n > z->in)
                return -1;
            const uint8_t *s = z->out - z->off;
            if (z->off >= n) {
                memcpy(z->out, s, n);
                z->out += n;
            } else {
                uint8_t *o = z->out;
                for (uint32_t k = 0; k < n; k++)
                    o[k] = s[k];
                z->out += n;
            }
            z->match -= n;
            budget -= n;
            if (!z->match)
                z->state = 0;
            break;
        }
        }
    }
    return 0;
}

#endif
