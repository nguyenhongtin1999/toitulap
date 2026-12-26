// Nén ảnh món đồ (còn kênh trong suốt) thành WebP ngay trên máy; Safari chưa tự nén được WebP
#include <stdlib.h>
#include <string.h>
#include "src/webp/encode.h"
#define EXP(n) __attribute__((export_name(#n)))
EXP(alloc) void* alloc(int n){return malloc((size_t)n);}
EXP(release) void release(void*p){free(p);}
static int length=0; EXP(size) int size(void){return length;}
EXP(encode) unsigned char* encode(const unsigned char*rgba,int w,int h,float q){
 WebPConfig c; WebPPicture p; WebPMemoryWriter m; if(!WebPConfigPreset(&c,WEBP_PRESET_PICTURE,q)||!WebPPictureInit(&p))return 0;
 c.method=4; c.alpha_quality=92; c.thread_level=0; c.use_sharp_yuv=0; p.width=w; p.height=h; p.use_argb=0; WebPMemoryWriterInit(&m); p.writer=WebPMemoryWrite; p.custom_ptr=&m;
 int ok=WebPPictureImportRGBA(&p,rgba,w*4)&&WebPEncode(&c,&p); WebPPictureFree(&p); if(!ok){WebPMemoryWriterClear(&m);length=0;return 0;} length=(int)m.size; return m.mem;
}
