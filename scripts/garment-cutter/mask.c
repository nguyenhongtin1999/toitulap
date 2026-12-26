// Sau mô hình: chỉnh mặt nạ theo màu, làm sắc mép theo ảnh, khử viền nền, cắt cho phần đoán loại đồ
static float root(float x){ union{float f;i32 i;}u={x}; u.i=(1<<29)+(u.i>>1)-(1<<22); float y=u.f; y=.5f*(y+x/y); return .5f*(y+x/y); }
static float logn(float x){ union{float f;i32 i;}u={x}; i32 e=((u.i>>23)&255)-127; u.i=(u.i&0x7fffff)|0x3f800000; float m=u.f; if(m>1.41421356f){m*=.5f;e++;} float t=(m-1)/(m+1),s=t*t; return 2*t*(1+s*(1.f/3+s*(.2f+s*(1.f/7+s/9))))+e*.69314718f; }
static float expo(float x){ if(x<-60)return 0; if(x>60)x=60; float k=x*1.44269504f; i32 n=(i32)(k>=0?k+.5f:k-.5f); float r=x-n*.69314718f; float e=1+r*(1+r*(.5f+r*(1.f/6+r*(1.f/24+r/120)))); union{float f;i32 i;}u; u.i=(n+127)<<23; return n<-126?0:e*u.f; }
static float clampf(float x,float a,float b){return x<a?a:x>b?b:x;}
static i32 maxi(i32 a,i32 b){return a>b?a:b;} static i32 mini(i32 a,i32 b){return a<b?a:b;}
#define MOI(T,n) ((T*)grab(sizeof(T)*(usize)(n)))
// khoảng cách tới điểm gần nhất có m==v
static void distance(const u8*m,u8 v,float*d,i32 w,i32 h){ const float X=1.41421356f; for(i32 i=0;i<w*h;i++)d[i]=m[i]==v?0:1e6f;
 for(i32 y=0;y<h;y++)for(i32 x=0;x<w;x++){float*p=d+y*w+x,b=*p; if(x&&p[-1]+1<b)b=p[-1]+1; if(y){if(p[-w]+1<b)b=p[-w]+1; if(x&&p[-w-1]+X<b)b=p[-w-1]+X; if(x<w-1&&p[-w+1]+X<b)b=p[-w+1]+X;} *p=b;}
 for(i32 y=h-1;y>=0;y--)for(i32 x=w-1;x>=0;x--){float*p=d+y*w+x,b=*p; if(x<w-1&&p[1]+1<b)b=p[1]+1; if(y<h-1){if(p[w]+1<b)b=p[w]+1; if(x<w-1&&p[w+1]+X<b)b=p[w+1]+X; if(x&&p[w-1]+X<b)b=p[w-1]+X;} *p=b;} }
// trung bình ô vuông bán kính r, ở mép thì chia theo số điểm thật có
static void box(const float*in,float*out,i32 w,i32 h,i32 r){ usize m=mark(); float*t=MOI(float,w*h),*c=MOI(float,w);
 for(i32 y=0;y<h;y++){const float*a=in+y*w;float s=0;for(i32 x=0;x<mini(r,w);x++)s+=a[x];for(i32 x=0;x<w;x++){if(x+r<w)s+=a[x+r];if(x-r-1>=0)s-=a[x-r-1];t[y*w+x]=s/(mini(x+r,w-1)-maxi(x-r,0)+1);}}
 for(i32 x=0;x<w;x++)c[x]=0; for(i32 y=0;y<mini(r,h);y++)for(i32 x=0;x<w;x++)c[x]+=t[y*w+x];
 for(i32 y=0;y<h;y++){ if(y+r<h){const float*a=t+(y+r)*w;for(i32 x=0;x<w;x++)c[x]+=a[x];} if(y-r-1>=0){const float*a=t+(y-r-1)*w;for(i32 x=0;x<w;x++)c[x]-=a[x];} float k=1.f/(mini(y+r,h-1)-maxi(y-r,0)+1);for(i32 x=0;x<w;x++)out[y*w+x]=c[x]*k; } release(m); }
#define N 20
static void smooth(float*h){ static const float k[3]={.4f,.24f,.06f}; float v[N]; i32 b[3]={1,N,N*N}; for(i32 a=0;a<3;a++){i32 s=b[a]; for(i32 i=0;i<N*N*N;i++){ if((i/s)%N)continue; for(i32 j=0;j<N;j++){float t=0;for(i32 q=-2;q<=2;q++){i32 z=j+q;if(z>=0&&z<N)t+=h[i+z*s]*k[q<0?-q:q];}v[j]=t;} for(i32 j=0;j<N;j++)h[i+j*s]=v[j]; } } }
// thu ảnh RGBA về w×h, lấy trung bình vùng; ra ba lớp màu 0..1
static void shrink(const u8*a,i32 W,i32 H,float*o,i32 w,i32 h){ for(i32 y=0;y<h;y++){ i32 y0=(i32)((long long)y*H/h),y1=maxi(y0+1,(i32)(((long long)(y+1)*H+h-1)/h)); for(i32 x=0;x<w;x++){ i32 x0=(i32)((long long)x*W/w),x1=maxi(x0+1,(i32)(((long long)(x+1)*W+w-1)/w)); i32 r=0,g=0,b=0,n=(y1-y0)*(x1-x0); for(i32 j=y0;j<y1;j++){const u8*p=a+(j*W+x0)*4;for(i32 i=x0;i<x1;i++,p+=4){r+=p[0];g+=p[1];b+=p[2];}} float k=1.f/(255.f*n); i32 q=y*w+x; o[q]=r*k;o[w*h+q]=g*k;o[2*w*h+q]=b*k; } } }
// chuẩn bị đầu vào cho mô hình: thu vuông S×S, chia cho giá trị lớn nhất, trừ trung bình
EXP(feed) void feed(const u8*a,i32 W,i32 H,float*o,i32 S){ static const float M[3]={.485f,.456f,.406f},D[3]={.229f,.224f,.225f}; shrink(a,W,H,o,S,S); float m=0; for(i32 i=0;i<3*S*S;i++)if(o[i]>m)m=o[i]; if(m<=0)m=1; for(i32 c=0;c<3;c++)for(i32 i=0;i<S*S;i++)o[c*S*S+i]=(o[c*S*S+i]/m-M[c])/D[c]; }
static float sample(const float*g,i32 w,i32 h,float x,float y){ x=clampf(x,0,w-1);y=clampf(y,0,h-1); i32 a=(i32)x,b=(i32)y,c=mini(a+1,w-1),d=mini(b+1,h-1); float u=x-a,v=y-b; return (g[b*w+a]*(1-u)+g[b*w+c]*u)*(1-v)+(g[d*w+a]*(1-u)+g[d*w+c]*u)*v; }
// z: kết quả thô R×R của mô hình; ra: độ đặc 0..255 đúng cỡ ảnh. them: chỗ người dùng tô (1 giữ, 2 bỏ) ở lưới w×h hoặc 0
EXP(grid) i32 grid(i32 W,i32 H){ i32 m=maxi(W,H); float k=m>360?360.f/m:1; return (maxi(1,(i32)(W*k+.5f))<<16)|maxi(1,(i32)(H*k+.5f)); }
EXP(matte) void matte(const u8*a,i32 W,i32 H,const float*z,i32 R,u8*ra,const u8*them){
 usize M=mark(); i32 c=grid(W,H),w=c>>16,h=c&65535,n=w*h,S=maxi(w,h); float*I=MOI(float,3*n),*p0=MOI(float,n),*p=MOI(float,n),*L=MOI(float,n),*T=MOI(float,n),*U=MOI(float,n); u8*m=MOI(u8,n); i32*ix=MOI(i32,n); shrink(a,W,H,I,w,h);
 for(i32 y=0;y<h;y++)for(i32 x=0;x<w;x++){float v=sample(z,R,R,(x+.5f)*R/w-.5f,(y+.5f)*R/h-.5f);p0[y*w+x]=p[y*w+x]=1/(1+expo(-v));}
 if(them)for(i32 i=0;i<n;i++)if(them[i])p0[i]=p[i]=them[i]==1?.995f:.005f;
 for(i32 i=0;i<n;i++)ix[i]=mini(N-1,(i32)(I[i]*N))*N*N+mini(N-1,(i32)(I[n+i]*N))*N+mini(N-1,(i32)(I[2*n+i]*N));
 float*F=MOI(float,N*N*N),*B=MOI(float,N*N*N); i32 dt=0;
 for(i32 lan=0;lan<2;lan++){ for(i32 i=0;i<N*N*N;i++)F[i]=B[i]=0; float f=0,b=0;
  for(i32 i=0;i<n;i++)m[i]=p[i]>.85f; distance(m,0,T,w,h); for(i32 i=0;i<n;i++)if(T[i]>S/80.f){F[ix[i]]++;f++;}
  for(i32 i=0;i<n;i++)m[i]=p[i]>.15f; distance(m,1,T,w,h); for(i32 i=0;i<n;i++)if(T[i]>S/48.f){B[ix[i]]++;b++;}
  if(f>=60&&b>=60){ smooth(F);smooth(B); for(i32 i=0;i<n;i++)U[i]=clampf(logn((F[ix[i]]/f+2e-5f)/(B[ix[i]]/b+2e-5f)),-4,4); box(U,L,w,h,1); } else for(i32 i=0;i<n;i++)L[i]=0;
  dt=0; for(i32 i=0;i<n;i++){m[i]=p[i]>.5f;dt+=m[i];} distance(m,0,T,w,h); distance(m,1,U,w,h); float q=root(dt>1?dt:1)*(lan?.07f:.05f); if(q<3)q=3;
  for(i32 i=0;i<n;i++){ if(them&&them[i])continue; float g=clampf(1.25f*(1-(T[i]+U[i]-1)/q),0,1),v=clampf(.6f*p0[i]+.4f*p[i],.04f,.96f); p[i]=1/(1+expo(-(logn(v/(1-v))+.75f*g*L[i]))); } }
 // khép khe hẹp nằm trong món (hình in trùng màu nền)
 { float r=root(dt>1?dt:1)*.021f; if(r<1)r=1; for(i32 i=0;i<n;i++)m[i]=p[i]>.5f; distance(m,1,T,w,h); u8*d=MOI(u8,n); for(i32 i=0;i<n;i++)d[i]=T[i]<=r; distance(d,0,U,w,h); for(i32 i=0;i<n;i++)if(U[i]>r&&p[i]<.5f&&p0[i]>.1f&&!(them&&them[i]==2))p[i]=.93f; }
 // giữ mảnh lớn, bỏ vụn, lấp lỗ nhỏ
 i32*nh=MOI(i32,n),*xe=MOI(i32,n),*dt2=MOI(i32,n+1); for(i32 lan=0;lan<2;lan++){ i32 k=0; for(i32 i=0;i<n;i++)nh[i]=0; float*tb=T; u8*bien=m; i32 lon=0;
  for(i32 i=0;i<n;i++){ if(nh[i]||(p[i]>.5f)==lan)continue; k++; i32 t=0,s=0; float q=0; u8 e=0; xe[t++]=i; nh[i]=k; while(t){ i32 j=xe[--t],x=j%w,y=j/w; s++; q+=p0[j]; if(!x||!y||x==w-1||y==h-1)e=1; i32 ke[4]={x?j-1:j,x<w-1?j+1:j,y?j-w:j,y<h-1?j+w:j}; for(i32 v=0;v<4;v++)if(!nh[ke[v]]&&(p[ke[v]]>.5f)!=lan){nh[ke[v]]=k;xe[t++]=ke[v];} } dt2[k]=s; tb[k]=q/s; bien[k<n?k:0]=e; if(s>lon)lon=s; }
  static i32 L1; if(!lan){ L1=lon; for(i32 i=0;i<n;i++)if(nh[i]&&dt2[nh[i]]<maxi((i32)(.1f*lon),(i32)(.002f*n))&&!(them&&them[i]==1))p[i]=.01f; }
  else for(i32 i=0;i<n;i++){ i32 q=nh[i]; if(q&&!bien[q]&&(dt2[q]<.006f*L1||(dt2[q]<.06f*L1&&tb[q]>.35f))&&!(them&&them[i]==2))p[i]=.97f; } }
 // lọc dẫn hướng theo ba kênh màu
 i32 r=maxi(3,(i32)(S/75.f+.5f)); float*mI[3],*ab[4],*mp=MOI(float,n); for(i32 q=0;q<3;q++)mI[q]=MOI(float,n); for(i32 q=0;q<4;q++)ab[q]=MOI(float,n); float*V[6],*C[3]; for(i32 q=0;q<6;q++)V[q]=MOI(float,n); for(i32 q=0;q<3;q++)C[q]=MOI(float,n);
 box(p,mp,w,h,r); for(i32 q=0;q<3;q++){box(I+q*n,mI[q],w,h,r);for(i32 i=0;i<n;i++)U[i]=I[q*n+i]*p[i];box(U,C[q],w,h,r);} for(i32 q=0,s=0;q<3;q++)for(i32 t=q;t<3;t++,s++){for(i32 i=0;i<n;i++)U[i]=I[q*n+i]*I[t*n+i];box(U,V[s],w,h,r);}
 for(i32 i=0;i<n;i++){ float x=mI[0][i],y=mI[1][i],v=mI[2][i],P=mp[i],e=1.5e-4f, s0=V[0][i]-x*x+e,s1=V[1][i]-x*y,s2=V[2][i]-x*v,s3=V[3][i]-y*y+e,s4=V[4][i]-y*v,s5=V[5][i]-v*v+e, c0=C[0][i]-x*P,c1=C[1][i]-y*P,c2=C[2][i]-v*P;
  float i0=s3*s5-s4*s4,i1=s2*s4-s1*s5,i2=s1*s4-s2*s3,i3=s0*s5-s2*s2,i4=s1*s2-s0*s4,i5=s0*s3-s1*s1,D=s0*i0+s1*i1+s2*i2; D=1/(D>1e-14f?D:1e-14f); float A0=(i0*c0+i1*c1+i2*c2)*D,A1=(i1*c0+i3*c1+i4*c2)*D,A2=(i2*c0+i4*c1+i5*c2)*D; V[0][i]=A0;V[1][i]=A1;V[2][i]=A2;V[3][i]=P-A0*x-A1*y-A2*v; }
 for(i32 q=0;q<4;q++)box(V[q],ab[q],w,h,r);
 // phóng về cỡ thật, làm mềm nhẹ rồi đổi ra độ đặc
 float*O=MOI(float,W*H),*t=MOI(float,maxi(W,H)+2); i32*xa=MOI(i32,W),*xb=MOI(i32,W); float*xf=MOI(float,W); for(i32 x=0;x<W;x++){float q=clampf((x+.5f)*w/W-.5f,0,w-1);xa[x]=(i32)q;xb[x]=mini(xa[x]+1,w-1);xf[x]=q-xa[x];}
 for(i32 y=0;y<H;y++){ float q=clampf((y+.5f)*h/H-.5f,0,h-1); i32 ya=(i32)q,yb=mini(ya+1,h-1); float g=q-ya; ya*=w;yb*=w; const u8*s=a+y*W*4; for(i32 x=0;x<W;x++,s+=4){ i32 u=xa[x],v=xb[x]; float f=xf[x],k0=(1-f)*(1-g),k1=f*(1-g),k2=(1-f)*g,k3=f*g;
  #define X5(G) (G[ya+u]*k0+G[ya+v]*k1+G[yb+u]*k2+G[yb+v]*k3)
  float P=X5(p),o=(X5(ab[0])*s[0]+X5(ab[1])*s[1]+X5(ab[2])*s[2])/255.f+X5(ab[3]); if(P>.96f&&o<.9f)o=.9f; if(P<.03f&&o>.1f)o=.1f; O[y*W+x]=o; } }
 i32 lap=maxi(1,(maxi(W,H)+320)/640); for(i32 l=0;l<lap;l++){ for(i32 y=0;y<H;y++){float*q=O+y*W,b=q[0];for(i32 x=0;x<W;x++){float v=q[x],d=x<W-1?q[x+1]:v;q[x]=.25f*b+.5f*v+.25f*d;b=v;}} float*b=t; for(i32 x=0;x<W;x++)b[x]=O[x]; for(i32 y=0;y<H;y++){float*q=O+y*W;for(i32 x=0;x<W;x++){float v=q[x],d=y<H-1?q[x+W]:v;q[x]=.25f*b[x]+.5f*v+.25f*d;b[x]=v;}} }
 for(i32 i=0;i<W*H;i++)ra[i]=(u8)(clampf((O[i]-.32f)/.36f,0,1)*255+.5f); release(M); }
// mép còn ám màu nền: lấy màu của điểm đặc gần nhất
EXP(clean) void clean(u8*a,const u8*al,i32 W,i32 H){ usize M=mark(); i32 n=W*H; i32*s=MOI(i32,n); u8*c=MOI(u8,n); 
 for(i32 y=0;y<H;y++)for(i32 x=0;x<W;x++){i32 i=y*W+x; c[i]=al[i]>=245&&(!x||al[i-1]>=245)&&(x==W-1||al[i+1]>=245)&&(!y||al[i-W]>=245)&&(y==H-1||al[i+W]>=245); s[i]=c[i]?i:-1;}
 #define GAN(j) { i32 q=s[j]; if(q>=0){ i32 dx=q%W-x,dy=q/W-y,d=dx*dx+dy*dy; if(d<b){b=d;s[i]=q;} } }
 for(i32 y=0;y<H;y++)for(i32 x=0;x<W;x++){i32 i=y*W+x; if(c[i])continue; i32 b=1<<30; if(x)GAN(i-1) if(y){GAN(i-W) if(x)GAN(i-W-1) if(x<W-1)GAN(i-W+1)} }
 for(i32 y=H-1;y>=0;y--)for(i32 x=W-1;x>=0;x--){i32 i=y*W+x; if(c[i])continue; i32 b=1<<30; if(s[i]>=0){i32 q=s[i],dx=q%W-x,dy=q/W-y;b=dx*dx+dy*dy;} if(x<W-1)GAN(i+1) if(y<H-1){GAN(i+W) if(x<W-1)GAN(i+W+1) if(x)GAN(i+W-1)} }
 for(i32 i=0;i<n;i++){ if(!c[i]&&s[i]>=0&&al[i]){ const u8*q=a+s[i]*4; float k=al[i]>=245?.35f:1; for(i32 z=0;z<3;z++)a[i*4+z]=(u8)(a[i*4+z]*(1-k)+q[z]*k+.5f); } a[i*4+3]=al[i]; } release(M); }
// cắt sát món thành bốn lớp 128×128 (màu trên nền xám và mặt nạ) cho phần đoán loại đồ; hop4: x0,y0,x1,y1
EXP(crop) i32 crop(const u8*a,i32 W,i32 H,float*o,i32 S,i32*hop4){ i32 x0=W,y0=H,x1=0,y1=0; for(i32 y=0;y<H;y++)for(i32 x=0;x<W;x++)if(a[(y*W+x)*4+3]>127){if(x<x0)x0=x;if(x>=x1)x1=x+1;if(y<y0)y0=y;if(y>=y1)y1=y+1;} hop4[0]=x0;hop4[1]=y0;hop4[2]=x1;hop4[3]=y1; if(x1<=x0||y1<=y0)return 0;
 float c=maxi(x1-x0,y1-y0)*1.12f/S,ox=(x0+x1)*.5f-c*S*.5f,oy=(y0+y1)*.5f-c*S*.5f; i32 k=maxi(1,(i32)(c+.5f)); if(k>6)k=6; for(i32 y=0;y<S;y++)for(i32 x=0;x<S;x++){ float r=0,g=0,b=0,t=0; for(i32 j=0;j<k;j++)for(i32 i=0;i<k;i++){ i32 u=(i32)(ox+(x+(i+.5f)/k)*c),v=(i32)(oy+(y+(j+.5f)/k)*c); if(ox+(x+(i+.5f)/k)*c<0||oy+(y+(j+.5f)/k)*c<0||u>=W||v>=H)continue; const u8*p=a+(v*W+u)*4; float q=p[3]/255.f; r+=p[0]*q;g+=p[1]*q;b+=p[2]*q;t+=q; } float n=1.f/(k*k),q=t*n; i32 e=y*S+x; o[e]=(r*n/255.f-.5f*q)*2; o[S*S+e]=(g*n/255.f-.5f*q)*2; o[2*S*S+e]=(b*n/255.f-.5f*q)*2; o[3*S*S+e]=q*2-1; } return 1; }
