// Shared offline garment renderer. Model axes right/up/forward, four samples per output pixel.
const {sin,cos,PI,sqrt,max,min,abs}=Math;
const clamp=x=>max(0,min(1,x));
const scale=4,W=76*scale,H=92*scale;
export function garmentFrame(yaw,pitch,atlas,cols,row,index,brass,boot,materials){
 const ca=cos(yaw),sa=sin(yaw),cp=cos(pitch),sp=sin(pitch);
const Z=new Float32Array(W*H),C=new Uint32Array(W*H);
Z.fill(-999);
function tri(a,b,c,col){
 const x=a[0],y=a[1],u=b[0]-x,v=b[1]-y,p=c[0]-x,q=c[1]-y,D=u*q-p*v;
 if(abs(D)<1e-6)return;
 const endX=min(W-1,max(x,b[0],c[0])),endY=min(H-1,max(y,b[1],c[1]));
 for(let j=max(0,Math.ceil(min(y,b[1],c[1])));j<=endY;j++)
 for(let i=max(0,Math.ceil(min(x,b[0],c[0])));i<=endX;i++){
  const l=((i-x)*q-(j-y)*p)/D,m=(u*(j-y)-v*(i-x))/D;
  if(l<-.00001||m<-.00001||l+m>1.00001)continue;
  const z=a[2]+l*(b[2]-a[2])+m*(c[2]-a[2]),k=j*W+i;
  if(z>Z[k]){Z[k]=z;C[k]=typeof col==="function" ? col(a[3]+l*(b[3]-a[3])+m*(c[3]-a[3]),a[4]+l*(b[4]-a[4])+m*(c[4]-a[4])) : col}
 }
}
 function project(x,y,z){
   const f=z*ca-x*sa;
   return [(38+x*ca+z*sa)*scale,(72-y*cp+f*sp)*scale,(y*sp+f*cp)*scale]
 }
 // Sections of a tapered mesh; optional surface function adds creases and tailoring.
 function loft(sections,place,colour,detail,n=36){
   let prev;
   for(const [y,rx,rz,zc=0,paint=colour] of sections){
    const ring=[];
    for(let i=0;i<=n;i++){
     const a=(i/n-.5)*PI*2,k=detail?detail(y,a):1;
     const point=place(rx*k*sin(a),y,zc+rz*k*cos(a));
     if(typeof colour==="function" || typeof paint==="function") point.push(a,y);
     ring.push(point);
     if(prev&&i){tri(prev[i-1],prev[i],ring[i],paint);tri(prev[i-1],ring[i],ring[i-1],paint)}
    }
    prev=ring
   }
 }
 function ball(fn,x,y,z,w,h,d,col){
   const rings=[];for(let j=0;j<=12;j++){const a=(j/12-.5)*PI;rings.push([y+h*sin(a),w*cos(a),d*cos(a),z])}
   loft(rings,(u,v,q)=>fn(x+u,v,q),col,null,24)
 }
 function finish(){
 // Screen-space normals, ambient occlusion, warm key and a cool rim.
 const out=new Uint8ClampedArray(W*H*4);

 for(let k=W;k<Z.length-W;k++){
   const z=Z[k];if(z< -900)continue;
   const dz=i=>abs(Z[k+i]-z)<5?Z[k+i]-z:0;
   const x=(dz(-1)-dz(1))*.5,y=(dz(W)-dz(-W))*.5,n=1/sqrt(1+x*x+y*y);
   let ao=0;
   for(const d of [6,-6,6*W,-6*W,4*W+4,-4*W+4,4*W-4,-4*W-4])if(Z[k+d]-z>6)ao+=.043;
   const key=max(0,(-.46*x+.71*y+.535)*n),rim=max(0,(x*.83+y*.51-.18)*n);
   const top=clamp((k/W/scale-18)/14);
   const lum=(.54+.62*key+.11*rim)*(1-ao)*(.53+.47*top);
   const shine=max(0,(-.225*x+.386*y+.895)*n)**22*(C[k]===brass?105:C[k]===boot?55:16);
   for(let ch=0;ch<3;ch++)out[4*k+ch]=((C[k]>>(16-8*ch))&255)*lum+shine+rim**3*[32,57,61][ch]+(1-key)*[3,5,9][ch];
   if(materials){
     out[4*k]=(materials.indexOf(C[k])+1)*20;
     out[4*k+1]=lum*175;
     out[4*k+2]=shine+rim**3*54+(1-key)*6;
   }
   out[4*k+3]=255
 }
 for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){
   const k=4*(y*W+x),dst=4*((row*184+y/2)*cols*152+index*152+x/2);
   const count=(out[k+3]+out[k+7]+out[k+W*4+3]+out[k+W*4+7])/255;
   if(!count)continue;
   for(let b=0;b<3;b++)atlas[dst+b]=Math.round((out[k+b]+out[k+b+4]+out[k+b+W*4]+out[k+b+W*4+4])/count);
   if(materials) atlas[dst]=out[k]||out[k+4]||out[k+W*4]||out[k+W*4+4];
   atlas[dst+3]=Math.round(count*255/4)
 }
 }
 return {project,ball,loft,finish};
}
