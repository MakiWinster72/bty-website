// Bake a seamless cylindrical cumulus layer. RGB stores skylight, alpha stores coverage.
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <random>
using namespace std;
constexpr int W=8192,H=1120;
float N[128][128][128]; unsigned char out[H][W][4];
float mixf(float a,float b,float t){return a+(b-a)*t;}
float smooth(float t){return t*t*(3-2*t);}
float noise(float x,float y,float z){
 int i=floor(x),j=floor(y),k=floor(z);x=smooth(x-i);y=smooth(y-j);z=smooth(z-k);
 auto row=[&](int a,int b){auto p=N[a&127][b&127];return mixf(p[i&127],p[(i+1)&127],x);};
 return mixf(mixf(row(k,j),row(k,j+1),y),mixf(row(k+1,j),row(k+1,j+1),y),z);
}
struct Ball{float x,y,z,r;}; Ball balls[200];
float density(float x,float y,float z,int group,int oct){
 float d=-100;
 for(int i=group*20;i<group*20+20;i++){
 auto b=balls[i];float X=x-b.x,Y=(y-b.y)*(y<b.y?1.38f:1.f),Z=z-b.z;
 d=max(d,b.r-sqrtf(X*X+Y*Y+Z*Z));}
 if(d<-.09)return 0;
 float a=.054,f=18;
 for(int i=0;i<oct;i++){d+=a*noise(x*f,y*f,z*f);a*=.51;f*=2.09;}
 return max(0.f,min(1.f,d*75));
}
int main(){mt19937 gen(4332);auto randf=[&](){return float(gen())/gen.max();};for(auto& l:N)for(auto& r:l)for(float& v:r)v=randf()*2-1;
 for(int g=0;g<10;g++)for(int i=0;i<20;i++){
 float x=randf()*.76-.38,r=.035+randf()*.079,h=g%3==0?.32:.18;
 if(i<8){x=(randf()-.5)*.28;r=.075+randf()*.081;}
 balls[g*20+i]={x,float(.032+r*.5+(i<8?h*randf():.035*randf())),float(randf()*.22-.11),r};}
 #pragma omp parallel for schedule(dynamic,4)
 for(int u=0;u<W;u++)for(int v=0;v<H;v++){
 float x=(u-W*.5f)*6.2831853/W,y=(H-v)*6.2831853/W,T=1,L=0;
 for(int g=0;g<10;g++){
 float X=remainderf(x-(-.425+g*.62832),6.2831853);if(abs(X)>.56)continue;
 float Y=y*(g==0?1.12f:g==1?1.42f:1.f); if(Y>.7)continue;
 for(float z=-.31;z<.31&&T>.004;z+=.004){float d=density(X,Y,z,g,6);if(!d)continue;
 float s=0;for(float t=.012;t<.32;t*=1.61)s+=density(X-t*.68,Y+t*.79,z+t*.24,g,4)*t;
 float light=clamp(.04f+Y*.96f+.92f*expf(-s*13),0.f,1.f);float a=d*.45;L+=T*a*light;T*=1-a;}}
 auto p=out[v][u];p[0]=p[1]=p[2]=clamp(int(255*L/(1.00001-T)),0,255);p[3]=255*(1-T);}
 fwrite(out,1,sizeof(out),stdout);}
