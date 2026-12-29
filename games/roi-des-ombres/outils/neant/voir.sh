#!/bin/zsh
# voir.sh sortie hauteur '{params}' : rend en double taille puis réduit
cd ${0:a:h}; H=$(($2*2)); W=$(($2*2*114/100)); SCULPT=sculpt node planche.mjs _$1.png $W $H dessin "$3" && node -e "
const s=require('sharp');(async()=>{const i=await s('_$1.png').resize({height:$2,kernel:'lanczos3'}).flop().png().toBuffer();await s(i).toFile('$1.png');await s(i).flatten({background:'#cfe6d6'}).toFile('$1-fond.png')})()"
