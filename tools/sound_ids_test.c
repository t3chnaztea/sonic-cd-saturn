/* Issue #4: records every sound request the real src/player.c makes.
   Sonic/Main.asm caps a spindash (45) or peelout (30) charge without a sound;
   RING.C, ITEM.C and SCORE.C award a life with sub_sync(122), the "Yes" voice. */
#include "player_replay.h"
#include "scd_player.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static unsigned seen[2048],order[64],count;
static void sink(short request){
    if((unsigned short)request<2048)seen[(unsigned short)request]++;
    if(count<64)order[count]=(unsigned short)request;count++;
}
static unsigned char *read_file(const char *name,size_t *size){
    FILE *f=fopen(name,"rb");if(!f){perror(name);exit(2);}
    fseek(f,0,SEEK_END);*size=ftell(f);rewind(f);
    unsigned char *data=malloc(*size);if(!data || fread(data,1,*size,f)!=*size)exit(2);
    fclose(f);return data;
}
static unsigned char *data,*collision;static size_t n,cn;static stage_t stage;
static void begin(void){
    if(stage_open(&stage,data,n) || scd_player_init(&stage,collision,cn,1))exit(2);
    scd_replay_begin(4);scd_player_audio_set(sink);
    memset(seen,0,sizeof(seen));count=0;
}
static void report(const char *name,unsigned peak){
    printf("%s charge_peak=%u requests=%u",name,peak,count);
    for(unsigned i=0;i<count && i<64;i++)printf(" %u",order[i]);
    puts("");
}
/* Hold `hold`, press jump on frames 5-7, release everything on frame 80. */
static unsigned charge(unsigned hold){
    unsigned peak=0;
    for(unsigned frame=0;frame<120;frame++){
        unsigned buttons=frame<80?hold|(frame>=5 && frame<8?SCD_JUMP:0):0;
        scd_player_step(buttons);
        unsigned c=scd_player_get().charge;if(c>peak)peak=c;
    }
    return peak;
}
int main(void){
    data=read_file("assets/generated/ppz1.bin",&n);
    collision=read_file("assets/generated/collision1.bin",&cn);
    int fail=0;
    begin();for(unsigned f=0;f<30;f++)scd_player_step(0);count=0;memset(seen,0,sizeof(seen));
    unsigned peak=charge(SCD_DOWN);report("spindash",peak);
    if(peak!=45 || !seen[156] || !seen[145] || seen[200])fail|=1;
    begin();for(unsigned f=0;f<30;f++)scd_player_step(0);count=0;memset(seen,0,sizeof(seen));
    peak=charge(SCD_UP);report("peelout",peak);
    if(peak!=30 || !seen[156] || seen[200])fail|=2;
    begin();scd_player_rings(100);report("rings100",0);
    if(count!=1 || order[0]!=122)fail|=4;
    begin();scd_player_powerup(0);report("monitor",0);
    if(count!=1 || order[0]!=122)fail|=8;
    begin();scd_player_points(50000);report("score50000",0);
    if(count!=1 || order[0]!=122)fail|=16;
    printf("result=%s mask=%d\n",fail?"FAIL":"PASS",fail);
    return fail?1:0;
}
