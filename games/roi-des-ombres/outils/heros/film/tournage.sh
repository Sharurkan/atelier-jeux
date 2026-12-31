# Tourne les vidéos du héros entre ses poses clés (poses.mjs), ComfyUI allumé.
# Depuis la racine : bash games/roi-des-ombres/outils/heros/film/tournage.sh <dossier des poses> <sortie> <tenue> <repos|course|boucle|haut-1|haut-1b|haut-2|haut-3|taille-1…|estoc-3> <graine>
# Un coup = trois vidéos (quatre pour haut) : 1 repos vers armé, 2 armé vers frappe, 3 frappe vers repos.
# Séries : 4 (épée), 4d (deux dagues, un bâton rose et un cyan ; coups en une étape de plus : haut-2b, de la frappe droite à la gauche), 4g (grands écrans : repos seul, en 960).
P=$1; S=$2; N=$3; n=${N%[dg]}; type=${N#$n}; taille=640; quoi=$4; graine=$5; A=games/roi-des-ombres/outils/mythes/anime.mjs
declare -A QUI=([0]="young black haired man in a grey hoodie and torn jeans" [1]="young black haired man in a green jacket with a brown scarf" [2]="black haired man in a grey hoodie and torn jeans" [3]="black haired swordsman in a dark blue coat with white fur collar" [4]="black haired swordsman in a black and purple coat" [5]="black haired swordsman in black armor and long torn cape" [6]="black haired swordsman in black and gold armor and long torn cape" [7]="long haired crowned king in black and gold armor and long torn cape")
Q="The ${QUI[$n]}"
CAPE="his clothes flap behind him, "; [ $n -ge 5 ] && CAPE="his single wide solid black cloth cape billows behind him to the right as one large piece of fabric, no strips, no ribbons, "
[ $n = 7 ] && CAPE="his face stays the same, his crown stays on his head, his very long black hair and his huge wide black cloth cape stream far behind him to the right the whole time, large and clearly visible, "
[ $n = 6 ] && CAPE="his face stays the same, his huge wide black cloth cape with purple lining is attached to his shoulders and streams far behind him to the right the whole time, large and clearly visible, "
[ $n = 3 ] && CAPE="his face stays the same, he keeps his long dark blue coat with its thick white fur collar, the long coat tails stream far behind him to the right the whole time, large and dark, "
[ $n = 4 ] && CAPE="his face stays the same, he keeps his long black coat with purple lining, the long coat tails stream far behind him to the right the whole time, large and dark, "
FIN="He holds one long straight rigid bright pink stick like a sword, always in the same hand, the hand on the side nearest to the viewer. His other hand stays empty. Only one stick. Static locked camera, full body always inside the frame, plain flat empty light green background, no shadow, no effects, no sparks, no camera movement, no zoom."
BATON="the stick stays low in his lowered hand, pointing down and forward, always at the same angle"
if [ -n "$type" ]; then
  FIN="He holds one short straight rigid bright pink stick in the hand nearest to the viewer, and one short straight rigid bright cyan stick in his other hand. Each hand always keeps its own stick, the sticks never change color or length. Only two sticks. Static locked camera, full body always inside the frame, plain flat empty light green background, no shadow, no effects, no sparks, no camera movement, no zoom."
  BATON="both sticks stay low in his lowered hands, pointing down and forward, always at the same angle"
fi
C="2D anime game character attack animation, dynamic full body motion, clothes and hair whipping with the movement."
fin=""; nb=17; de=repos
case $quoi in
  repos) nb=33; T="2D anime game character idle animation. $Q stands calm, chest and shoulders breathe slowly, his clothes and hair wave and flow in the wind, feet stay planted, the pose stays almost the same."; [ "$type" = d ] && { fin=repos; T="$T His arms hang down, his hands and both sticks stay low and do not move."; }; [ "$type" = g ] && { taille=960; fin=repos; T="2D anime game character idle animation. $Q stands still in a strong wind. The wind blows hard from the left: his coat, his clothes and his hair wave and flap widely to the right the whole time, with big flowing cloth waves. He breathes deeply, chest and shoulders rise and fall. His feet stay planted, his arms and hands stay down and do not move."; };;
  appel) fin=appel; T="2D anime game character animation. $Q slowly raises his far empty hand, arm stretched straight forward to the left at shoulder height, open palm, commanding, his clothes and hair rise in the wind. His near hand keeps the stick low.";;
  appel-b) de=appel; fin=appel; T="2D anime game character animation. $Q holds his far empty hand stretched straight forward, commanding, almost still, his clothes and hair wave strongly in the wind. His near hand keeps the stick low.";;
  course) nb=33; T="2D anime game character run cycle animation, side view. $Q starts running fast toward the left, running in place like on a treadmill, always staying in the center of the image, leaning forward, long strides, knees high, ${CAPE}${BATON}. Continuous repeating run cycle.";;
  haut-1) fin=haut-leve; T="$C $Q raises his near arm forward, the arm that holds the stick, the stick swings up in front of him. His far arm stays down.";;
  haut-1b) de=haut-leve; fin=haut-arme; T="$C $Q keeps raising his near arm, the arm that holds the stick, high above his head, the stick tips back behind his head. His far arm stays down.";;
  boucle) nb=25; T="2D anime game character run cycle animation, side view. $Q is running fast toward the left, running in place like on a treadmill, always staying in the center of the image, leaning forward, long strides, legs alternate, knees high, ${CAPE}${BATON}. Seamless looping run cycle.";;
  haut-2) de=haut-arme; fin=haut-frappe; T="$C $Q lunges forward to the left and slashes the stick down hard from above his head in one fast powerful cut.";;
  taille-1) fin=taille-arme; T="$C $Q twists his body back and pulls the stick back to the right, ready to strike.";;
  taille-2) de=taille-arme; fin=taille-frappe; T="$C $Q lunges forward to the left and swings the stick in one fast wide horizontal cut with full body rotation.";;
  estoc-1) fin=estoc-arme; T="$C $Q pulls his elbow back and points the stick forward to the left, ready to thrust.";;
  estoc-2) de=estoc-arme; fin=estoc-frappe; T="$C $Q lunges low and deep forward to the left and thrusts the stick straight ahead, arm fully extended.";;
  *-3) de=${quoi%-3}-frappe; fin=repos; T="$C $Q slowly stands back up, steps back and returns to his calm standing pose, lowering the stick.";;
esac
if [ "$type" = d ]; then case $quoi in
  haut-1) T="$C $Q raises his near arm forward, the pink stick swings up in front of him. His far arm with the cyan stick stays down.";;
  haut-1b) T="$C $Q keeps raising his near arm high above his head, the pink stick tips back behind his head. His far arm with the cyan stick stays down.";;
  haut-2) T="$C $Q lunges forward to the left, slashes the pink stick down hard, and raises his far arm with the cyan stick up high.";;
  haut-2b) de=haut-frappe; fin=haut-suite; T="$C $Q slashes the cyan stick down and forward to the left with his far arm in one fast cut, the pink stick stays low.";;
  taille-1) T="$C $Q twists his body back and pulls the pink stick back across his chest, ready to strike, the cyan stick stays low.";;
  taille-2) T="$C $Q lunges forward to the left and swings the pink stick in one fast horizontal cut.";;
  taille-2b) de=taille-frappe; fin=taille-suite; T="$C $Q swings the cyan stick forward to the left with his far arm in one fast horizontal cut, the pink stick comes back.";;
  estoc-1) T="$C $Q pulls both elbows back and points both sticks forward to the left, ready to thrust.";;
  estoc-2) T="$C $Q lunges low and deep forward to the left and thrusts both sticks straight ahead, both arms extended.";;
  *-3) de=${quoi%-3}-suite; fin=repos; T="$C $Q slowly stands back up, steps back and returns to his calm standing pose, lowering both sticks.";;
esac; fi
# La boucle de course part de la dernière image de la course, et y revient
D=$P/$N-$de.png; A2=${fin:+$P/$N-$fin.png}; [ $quoi = boucle ] && D=$(ls $S/$N-course-$graine/0*.png | tail -1) && A2=$D
echo -n "$N $quoi $graine : "; node $A $D $S/$N-$quoi-$graine "$T $FIN" $graine $nb $taille $A2
