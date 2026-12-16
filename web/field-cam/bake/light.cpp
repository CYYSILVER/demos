#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <iostream>
#include <limits>
#include <vector>
#include <thread>
#include <atomic>
using namespace std;

struct V {
    float x,y,z;
    float operator[](int i) const {return i==0?x:(i==1?y:z);}
    V operator+(V v) const {return {x+v.x,y+v.y,z+v.z};}
    V operator-(V v) const {return {x-v.x,y-v.y,z-v.z};}
    V operator*(float s) const {return {x*s,y*s,z*s};}
    V operator*(V v) const {return {x*v.x,y*v.y,z*v.z};}
    float dot(V b) const {return x*b.x+y*b.y+z*b.z;}
    float norm() const {return sqrtf(dot(*this));}
    V unit() const {return *this*(1.f/norm());}
    V inv() const {return {1/(x+1e-18f),1/(y+1e-18f),1/(z+1e-18f)};}
};
V smaller(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V larger(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
V absolute(V a){return {fabsf(a.x),fabsf(a.y),fabsf(a.z)};}
struct Bound {
    V lo{1e6,1e6,1e6}, hi{-1e6,-1e6,-1e6};
    bool hit(V p,V inv,float t) const {
        V l=(lo-p)*inv,h=(hi-p)*inv;
        V a=smaller(l,h),b=larger(l,h);
        return max(max(a.x,a.y),max(a.z,.0005f))<min(min(b.x,b.y),min(b.z,t));
    }
};
struct Block {V p,size,u,v,w;};
struct Object {Bound bound; bool aligned; Block frame;};
struct Node {Bound bound; int start=0,count=0,left=0,right=0;};
struct Lamp {V p, color;float radius;};
struct Patch {V p,u,v,n;float x,y,w,h,skip;};
vector<Node> tree;
vector<Object> objects;
vector<Lamp> lamps;
vector<Patch> patches;
vector<unsigned char> pixels;
int width,height,quality;
atomic<int> nextPatch(0);

int build(int start,int end) {
    int id=tree.size();
    tree.push_back({});
    Bound box;
    for(int i=start;i<end;i++) {
        box.lo=smaller(box.lo,objects[i].bound.lo);
        box.hi=larger(box.hi,objects[i].bound.hi);
    }
    tree[id].bound=box;
    if(end-start<=4) {tree[id].start=start;tree[id].count=end-start;return id;}
    float best=1e30f;
    int dim=0,cut=(start+end)/2;
    for(int d=0;d<3;d++){
        float lower=1e6f,upper=-1e6f;
        for(int i=start;i<end;i++) {
            float c=objects[i].frame.p[d];
            lower=min(lower,c);upper=max(upper,c);
        }
        if(upper-lower<.02f) continue;
        for(int step=1;step<7;step++){
            float k=lower+(upper-lower)*step/7;
            Bound a,b;int n=0;
            for(int i=start;i<end;i++){
                auto &o=objects[i]; bool l=o.frame.p[d]<k;
                auto &s=l?a:b;
                s.lo=smaller(s.lo,o.bound.lo);s.hi=larger(s.hi,o.bound.hi);n+=l;
            }
            auto area=[](Bound box){V s=box.hi-box.lo;return s.x*s.y+s.y*s.z+s.x*s.z;};
            float cost=n*area(a)+(end-start-n)*area(b);
            if(cost<best && n>0 && n<end-start){dim=d;cut=start+n;best=cost;}
        }
    }
    nth_element(objects.begin()+start,objects.begin()+cut,objects.begin()+end,[dim](const Object&a,const Object&b){return a.frame.p[dim]<b.frame.p[dim];});
    int l=build(start,cut),r=build(cut,end);
    tree[id].left=l;tree[id].right=r;return id;
}
bool blocked(V p,V d,float t){
    int stack[128]={0},len=1;
    V inv=d.inv();
    while(len){
        auto &node=tree[stack[--len]];
        if(!node.bound.hit(p,inv,t)) continue;
        if(!node.count){stack[len++]=node.left;stack[len++]=node.right;continue;}
        for(int i=node.start;i<node.start+node.count;i++){
            auto &obj=objects[i];
            if(!obj.bound.hit(p,inv,t)) continue;
            if(obj.aligned) return true;
            auto &f=obj.frame;
            V off=p-f.p,local{off.dot(f.u),off.dot(f.v),off.dot(f.w)},ray{d.dot(f.u),d.dot(f.v),d.dot(f.w)};
            if(Bound{f.size*(-.5f),f.size*.5f}.hit(local,ray.inv(),t))return true;
        }
    }
    return false;
}
thread_local uint32_t seed=42;
float random01(){
    seed ^= seed<<13; seed^=seed>>17;seed^=seed<<5;
    return float(seed&0xffffff)/16777216.f;
}
V sphere(){
    float z=random01()*2-1,phi=random01()*6.2831853f,s=sqrtf(1-z*z);
    return {s*cosf(phi),s*sinf(phi),z};
}
const V sun=V{-1,.56f,-.45f}.unit();
const V sunTint={4.4f,4.95f,5.2f};
V illuminate(V p,V n) {
    float occ=0,sky=0;
    int samples=quality*3+3;
    for(int i=0;i<samples;i++){
        V dir=(sphere()+n).unit();
        if(!blocked(p,dir,.13f+random01()*1.55f)) {
            occ+=1;
            if(dir.x<0 && !blocked(p,dir,24)) sky+=1;
        }
    }
    occ/=samples;sky/=samples;
    float west=clamp((3-p.x)/11,0.f,1.f);
    float central=clamp((p.z+10)/8,0.f,1.f);
    float top=1+.17f*n.y;
    V ambient=V{.085f,.125f,.163f}*((.51f+.28f*central+1.3f*west)*top);
    V light=ambient*(.14f+occ*.86f)+V{1.18f,1.64f,2.35f}*sky;
    if(sun.dot(n)>0) {
        float visible=0;
        for(int j=0;j<quality;j++) visible+=!blocked(p,sun+sphere()*.013f,36);
        light=light+sunTint*(sun.dot(n)*visible/quality);
    }
    for(auto &l:lamps) {
        V delta=l.p-p;
        float ds=delta.dot(delta);
        if(ds>125 || delta.dot(n)<-l.radius) continue;
        float fade=1-ds/125;
        float weight=fade*fade/(ds+.14f);
        if(weight*(l.color.x+l.color.y+l.color.z)<.02f)continue;
        float value=0;
        int count=ds>45?max(1,quality/3):quality;
        for(int j=0;j<count;j++){
            V dir=delta+sphere()*l.radius;
            float c=max(0.f,dir.dot(n)/dir.norm());
            if(c>0 && !blocked(p,dir,.99f))value+=c;
        }
        light=light+l.color*(weight*(.035f*occ+value/count));
    }
    return light;
}
unsigned char encode(float c){return (unsigned char)(255.f*sqrtf(max(0.f,min(1.f,c/12.f)))+.5f);}
int at(int x,int y){return 3*(x+width*y);}
void render() {
    int index;
    while((index=nextPatch++)<patches.size()) {
        Patch &s=patches[index];
        if(s.skip)continue;
        seed= 89771+index*1601;
        int w=s.w,h=s.h;
        vector<V> values(w*h);
        for(int y=0;y<h;y++)for(int x=0;x<w;x++){
            V origin=s.p+s.n*.012f+s.u*((x+.5f)/w-.5f)+s.v*((y+.5f)/h-.5f);
            values[y*w+x]=illuminate(origin,s.n);
        }
        for(int y=-1;y<=h;y++)for(int x=-1;x<=w;x++){
            int a=clamp(x,0,w-1),b=clamp(y,0,h-1);
            V total{0,0,0};float weight=0;
            for(int j=max(b-1,0);j<=min(b+1,h-1);j++)for(int i=max(a-1,0);i<=min(a+1,w-1);i++){
                float k=(i==a?2.f:1.f)*(j==b?2.f:1.f);
                total=total+values[j*w+i]*k;weight+=k;
            }
            int base=at(s.x+x,s.y+y);
            for(int d=0;d<3;d++)pixels[base+d]=encode(total[d]/weight);
        }
    }
}
int main(int argc,char**argv) {
    int counts[5];
    if(fread(counts,sizeof(int),5,stdin)!=5)return 2;
    width=counts[0];height=counts[1];quality=argc>1?atoi(argv[1]):3;
    vector<Block> blocks(counts[2]);lamps.resize(counts[3]);patches.resize(counts[4]);
    fread(blocks.data(),sizeof(Block),blocks.size(),stdin);
    fread(lamps.data(),sizeof(Lamp),lamps.size(),stdin);
    fread(patches.data(),sizeof(Patch),patches.size(),stdin);
    for(auto &b:blocks){
        V r=(absolute(b.u)*b.size.x+absolute(b.v)*b.size.y+absolute(b.w)*b.size.z)*.5f;
        auto straight=[](V a){return max({fabsf(a.x),fabsf(a.y),fabsf(a.z)})>.99999f;};
        objects.push_back({{b.p-r,b.p+r},straight(b.u)&&straight(b.v)&&straight(b.w),b});
    }
    build(0,objects.size());
    pixels.resize(width*height*3);
    vector<thread> pool;
    for(int i=0;i<min(6u,max(2u,thread::hardware_concurrency()-1));i++)pool.emplace_back(render);
    for(auto &worker:pool)worker.join();
    printf("P6\n%d %d\n255\n",width,height);
    fwrite(pixels.data(),1,pixels.size(),stdout);
}
