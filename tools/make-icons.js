// Draws the app icons (green square, white bowl with steam). Run: node tools/make-icons.js
const zlib = require('zlib'), fs = require('fs'), path = require('path');
function crc(buf){let c,t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}
  let r=0xffffffff;for(const b of buf)r=t[(r^b)&255]^(r>>>8);return(r^0xffffffff)>>>0}
function chunk(type,data){const len=Buffer.alloc(4);len.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(type),data]);
  const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([len,td,c])}
function png(size, px){
  const raw=Buffer.alloc((size*3+1)*size);
  for(let y=0;y<size;y++){raw[y*(size*3+1)]=0;for(let x=0;x<size;x++){const [r,g,b]=px(x/size,y/size);const o=y*(size*3+1)+1+x*3;raw[o]=r;raw[o+1]=g;raw[o+2]=b}}
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
const GREEN=[31,107,79], WHITE=[255,255,255];
function art(u,v){
  // bowl: lower half of a disc centred (.5,.5) radius .27, flat rim at v=.5; steam: three short bars
  const dx=u-.5, dy=v-.5;
  if(v>=.5 && dx*dx+dy*dy<=.27*.27) return WHITE;
  if(v>=.485&&v<=.515&&Math.abs(dx)<=.31) return WHITE;
  for(const sx of [.38,.5,.62]) if(Math.abs(u-sx)<=.022 && v>=.27&&v<=.42) return WHITE;
  return GREEN;
}
const out=path.join(__dirname,'..','docs','icons');
for(const [name,size] of [['icon-192.png',192],['icon-512.png',512],['apple-touch-icon.png',180]])
  fs.writeFileSync(path.join(out,name),png(size,art));
console.log('icons written');
