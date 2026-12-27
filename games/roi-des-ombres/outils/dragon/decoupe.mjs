// Détoure, retourne et exporte les deux poses. À lancer depuis ce dossier, après planche.mjs (voir LISEZMOI.txt).
import sharp from 'sharp';
const A='../../assets/';let B=[1e9,1e9,0,0];
for(const i of[1,2]){const{data,info}=await sharp(`j${i}.png`).raw().toBuffer({resolveWithObject:true});for(let y=0;y<info.height;y+=2)for(let x=0;x<info.width;x+=2)if(data[(y*info.width+x)*4+3]>8){B[0]=Math.min(B[0],x);B[1]=Math.min(B[1],y);B[2]=Math.max(B[2],x);B[3]=Math.max(B[3],y)}}
const box={left:B[0]-4,top:B[1]-4,width:B[2]-B[0]+8,height:B[3]-B[1]+8};
for(const[i,n]of[[1,'neant'],[2,'neant-attaque']]){const m=await sharp(`j${i}.png`).extract(box).flop().resize({width:760}).webp({quality:86,alphaQuality:95}).toFile(A+n+'.webp');console.log(n,m.width,m.height,m.size)}
