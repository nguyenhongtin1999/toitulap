// Máy chạy mô hình tách nền, viết tay cho vừa đủ: chập 3×3 bằng Winograd F(4,3), gộp, phóng đôi, nối, cộng.
// Biên dịch hai bản từ cùng một nguồn: có SIMD và không SIMD. Không dùng thư viện ngoài.
typedef unsigned char u8; typedef signed char i8; typedef int i32; typedef unsigned long usize;
typedef float f4 __attribute__((vector_size(16),aligned(4)));
#define LD(p) (*(const f4*)(p))
#define ST(p,v) (*(f4*)(p)=(v))
#define S4(x) ((f4){(x),(x),(x),(x)})
#define EXP(n) __attribute__((export_name(#n)))
extern u8 __heap_base; static usize top=0;
static void* grab(usize n){ if(!top)top=(usize)&__heap_base; top=(top+63)&~63ul; usize p=top; top+=n; usize need=(top+65535)>>16,have=__builtin_wasm_memory_size(0); if(need>have&&__builtin_wasm_memory_grow(0,need-have)==(usize)-1)return 0; return (void*)p; }
EXP(alloc) void* alloc(i32 n){return grab((usize)n);}
EXP(mark) usize mark(void){ if(!top)top=(usize)&__heap_base; return top; }
EXP(release) void release(usize m){ top=m; }
static void copy4(float*d,const float*s,i32 n){ i32 i=0; for(;i+4<=n;i+=4)ST(d+i,LD(s+i)); for(;i<n;i++)d[i]=s[i]; }

#define NT 24
// Đổi hạt 3×3 sang 36 tần số, xếp theo nhóm bốn kênh ra: [36][nhóm][kênh vào][4]
static void toSpectrum(float*A,const float*w,i32 cout,i32 cin){
 static const float G[6][3]={{1.f/4,0,0},{-1.f/6,-1.f/6,-1.f/6},{-1.f/6,1.f/6,-1.f/6},{1.f/24,1.f/12,1.f/6},{1.f/24,-1.f/12,1.f/6},{0,0,1}};
 i32 nb=(cout+3)>>2; for(i32 i=0;i<36*nb*cin*4;i++)A[i]=0;
 for(i32 o=0;o<cout;o++)for(i32 c=0;c<cin;c++){ const float*k=w+(o*cin+c)*9; float t[6][3];
  for(i32 a=0;a<6;a++)for(i32 b=0;b<3;b++)t[a][b]=G[a][0]*k[b]+G[a][1]*k[3+b]+G[a][2]*k[6+b];
  for(i32 a=0;a<6;a++)for(i32 b=0;b<6;b++)A[(((a*6+b)*nb+(o>>2))*cin+c)*4+(o&3)]=t[a][0]*G[b][0]+t[a][1]*G[b][1]+t[a][2]*G[b][2]; }
}
#define BT(a,b,c,d,e,f,A,B,C,D,E,F) { f4 p_=(d)-4.f*(b),q_=(e)-4.f*(c),r_=(e)-(c),s_=2.f*((d)-(b)); A=4.f*(a)-5.f*(c)+(e); B=q_+p_; C=q_-p_; D=r_+s_; E=r_-s_; F=4.f*(b)-5.f*(d)+(f); }
#define AT(a,b,c,d,e,f,A,B,C,D) { f4 p_=(b)+(c),q_=(b)-(c),r_=(d)+(e),s_=(d)-(e); A=(a)+p_+r_; B=q_+2.f*s_; C=p_+4.f*r_; D=q_+8.f*s_+(f); }
// Một lô ô 4×4: gom ảnh vào, nhân, trải ảnh ra
static void tiles(const float*in,float*out,i32 cin,i32 cout,i32 H,i32 W,i32 dil,i32 oy,i32 ox,i32 h,i32 w,const float*A,const float*bias,i32 relu,i32 t0,i32 nt,i32 tw,float*B,float*C){
 i32 nb=(cout+3)>>2,N=(nt+7)&~7; f4 g[36],m[36]; float s[36*4];
 for(i32 c=0;c<cin;c++){ const float*I=in+c*H*W;
  for(i32 t=0;t<nt;t+=4){
   for(i32 k=0;k<4;k++){ i32 T=t0+t+k; if(t+k>=nt){for(i32 i=0;i<36;i++)s[i*4+k]=0;continue;}
    i32 y=(T/tw)*4-1,x=(T%tw)*4-1; 
    if(y>=0&&x>=0&&y+6<=h&&x+6<=w&&dil==1){ const float*p=I+y*W+x; for(i32 a=0;a<6;a++,p+=W)for(i32 b=0;b<6;b++)s[(a*6+b)*4+k]=p[b]; }
    else for(i32 a=0;a<6;a++)for(i32 b=0;b<6;b++){ i32 yy=y+a,xx=x+b; s[(a*6+b)*4+k]=(yy<0||xx<0||yy>=h||xx>=w)?0.f:I[(oy+yy*dil)*W+ox+xx*dil]; } }
   for(i32 i=0;i<36;i++)g[i]=LD(s+i*4);
   for(i32 a=0;a<6;a++){f4*r=g+a*6; f4 A0,A1,A2,A3,A4,A5; BT(r[0],r[1],r[2],r[3],r[4],r[5],A0,A1,A2,A3,A4,A5) r[0]=A0;r[1]=A1;r[2]=A2;r[3]=A3;r[4]=A4;r[5]=A5;}
   for(i32 b=0;b<6;b++){f4*r=g+b; f4 A0,A1,A2,A3,A4,A5; BT(r[0],r[6],r[12],r[18],r[24],r[30],A0,A1,A2,A3,A4,A5) m[b]=A0;m[6+b]=A1;m[12+b]=A2;m[18+b]=A3;m[24+b]=A4;m[30+b]=A5;}
   i32 tb=t>>3,hv=t&4; for(i32 f=0;f<36;f++)ST(B+((f*(N>>3)+tb)*cin+c)*8+hv,m[f]);
  } }
 for(i32 f=0;f<36;f++)for(i32 ob=0;ob<nb;ob++){ const float*K=A+(f*nb+ob)*cin*4; for(i32 tb=0;tb<(N>>3);tb++){ const float*b=B+(f*(N>>3)+tb)*cin*8,*k=K;
   f4 c0=S4(0),c1=c0,c2=c0,c3=c0,d0=c0,d1=c0,d2=c0,d3=c0;
   for(i32 c=0;c<cin;c++,b+=8,k+=4){ f4 u=LD(b),v=LD(b+4),q; q=S4(k[0]);c0+=q*u;d0+=q*v; q=S4(k[1]);c1+=q*u;d1+=q*v; q=S4(k[2]);c2+=q*u;d2+=q*v; q=S4(k[3]);c3+=q*u;d3+=q*v; }
   float*o=C+(ob*(N>>3)+tb)*36*32+f*32; ST(o,c0);ST(o+4,d0);ST(o+8,c1);ST(o+12,d1);ST(o+16,c2);ST(o+20,d2);ST(o+24,c3);ST(o+28,d3); } }
 for(i32 o=0;o<cout;o++){ float*O=out+o*H*W; f4 bi=S4(bias[o]),z=S4(0);
  for(i32 t=0;t<nt;t+=4){ const float*q=C+((o>>2)*(N>>3)+(t>>3))*36*32+(o&3)*8+(t&4); for(i32 f=0;f<36;f++)g[f]=LD(q+f*32);
   for(i32 b=0;b<6;b++){f4 A0,A1,A2,A3; AT(g[b],g[6+b],g[12+b],g[18+b],g[24+b],g[30+b],A0,A1,A2,A3) m[b]=A0;m[6+b]=A1;m[12+b]=A2;m[18+b]=A3;}
   for(i32 a=0;a<4;a++){f4*r=m+a*6; f4 A0,A1,A2,A3; AT(r[0],r[1],r[2],r[3],r[4],r[5],A0,A1,A2,A3) A0+=bi;A1+=bi;A2+=bi;A3+=bi;
    ST(s+a*16,A0);ST(s+a*16+4,A1);ST(s+a*16+8,A2);ST(s+a*16+12,A3);}
   if(relu)for(i32 i=0;i<64;i++)s[i]=s[i]>0?s[i]:0;
   for(i32 k=0;k<4&&t+k<nt;k++){ i32 T=t0+t+k,y=(T/tw)*4,x=(T%tw)*4; for(i32 a=0;a<4&&y+a<h;a++)for(i32 b=0;b<4&&x+b<w;b++)O[(oy+(y+a)*dil)*W+ox+(x+b)*dil]=s[(a*4+b)*4+k]; }
  } }
}
static void conv(const float*in,float*out,i32 cin,i32 cout,i32 H,i32 W,i32 dil,const float*A,const float*bias,i32 relu,float*B,float*C){
 for(i32 oy=0;oy<dil;oy++)for(i32 ox=0;ox<dil;ox++){ i32 h=(H-oy+dil-1)/dil,w=(W-ox+dil-1)/dil,tw=(w+3)>>2,n=((h+3)>>2)*tw; for(i32 t=0;t<n;t+=NT)tiles(in,out,cin,cout,H,W,dil,oy,ox,h,w,A,bias,relu,t,n-t<NT?n-t:NT,tw,B,C); }
}
static void pool(const float*in,float*out,i32 c,i32 h,i32 w){ i32 H=(h+1)>>1,W=(w+1)>>1; for(i32 k=0;k<c;k++,in+=h*w)for(i32 y=0;y<H;y++){const float*a=in+2*y*w,*b=2*y+1<h?a+w:a;for(i32 x=0;x<W;x++){i32 p=2*x,q=p+1<w?p+1:p;float m=a[p]>a[q]?a[p]:a[q],n=b[p]>b[q]?b[p]:b[q];*out++=m>n?m:n;}} }
static void double2(const float*in,float*out,i32 c,i32 h,i32 w){ i32 W=w*2; for(i32 k=0;k<c;k++,in+=h*w)for(i32 y=0;y<h*2;y++,out+=W){ i32 a=(y-1)>>1,b=a+1; float fb=(y&1)?.25f:.75f,fa=1-fb; if(a<0)a=0; if(b>=h)b=h-1; const float*p=in+a*w,*q=in+b*w; 
  for(i32 x=0;x<W;x++){ i32 u=(x-1)>>1,v=u+1; float gv=(x&1)?.25f:.75f,gu=1-gv; if(u<0)u=0; if(v>=w)v=w-1; out[x]=fa*(gu*p[u]+gv*p[v])+fb*(gu*q[u]+gv*q[v]); } } }
// Chương trình: mỗi phép 12 số nguyên. 1 chập, 2 gộp, 3 phóng đôi, 4 nối, 5 cộng, 6 lấy trung bình, 7 nối dày
EXP(prepare) void prepare(const i32*P,i32 n,const i8*W8,const float*so,float*K){ // mở trọng số 8 bit rồi đổi sang tần số
 float*t=(float*)grab(0); for(i32 i=0;i<n;i++,P+=12)if(P[0]==1){ i32 cin=P[3],cout=P[4],c=cin*cout*9; usize m=mark(); float*w=(float*)grab(c*4); const i8*q=W8+P[9]; for(i32 o=0;o<cout;o++){float s=so[P[10]+o];for(i32 j=0;j<cin*9;j++){i32 v=q[o*cin*9+j];w[o*cin*9+j]=v*(v<0?-v:v)*s;}} toSpectrum(K+P[11],w,cout,cin); release(m);} (void)t; }
EXP(run) void run(const i32*P,i32 n,const float*so,const float*K,float*T,float*B,float*C,const i8*W8){
 for(i32 i=0;i<n;i++,P+=12){ const float*a=T+P[1]; float*o=T+P[2];
  if(P[0]==1)conv(a,o,P[3],P[4],P[5],P[6],P[7],K+P[11],so+P[10]+P[4],P[8],B,C);
  else if(P[0]==2)pool(a,o,P[3],P[5],P[6]);
  else if(P[0]==3)double2(a,o,P[3],P[5],P[6]);
  else if(P[0]==4){ i32 s=P[5]*P[6]; copy4(o,a,P[3]*s); copy4(o+P[3]*s,T+P[9],P[4]*s); }
  else if(P[0]==5){ const float*b=T+P[9]; i32 s=P[3]*P[5]*P[6],j=0; for(;j+4<=s;j+=4)ST(o+j,LD(a+j)+LD(b+j)); for(;j<s;j++)o[j]=a[j]+b[j]; }
  else if(P[0]==6){ i32 s=P[5]*P[6]; for(i32 c=0;c<P[3];c++){float t=0;for(i32 j=0;j<s;j++)t+=a[c*s+j];o[c]=t/s;} }
  else if(P[0]==7){ const i8*q=W8+P[9]; for(i32 c=0;c<P[4];c++){float t=so[P[10]+P[4]+c],s=so[P[10]+c];for(i32 j=0;j<P[3];j++){i32 v=q[c*P[3]+j];t+=v*(v<0?-v:v)*s*a[j];}o[c]=t;} }
 }
}

#include "mask.c"
