# Tourne les vidéos du héros entre ses poses clés (poses.mjs), ComfyUI allumé.
# Depuis la racine : bash games/roi-des-ombres/outils/heros/film/tournage.sh <dossier des poses> <sortie> <tenue> <repos|course|boucle|haut-1|haut-1b|haut-2|haut-3|taille-1…|estoc-3> <graine>
# Un coup = trois vidéos (quatre pour haut) : 1 repos vers armé, 2 armé vers frappe, 3 frappe vers repos.
P=$1; S=$2; n=$3; quoi=$4; graine=$5; A=games/roi-des-ombres/outils/mythes/anime.mjs
declare -A QUI=([0]="young black haired man in a grey hoodie and torn jeans" [1]="young black haired man in a green jacket with a brown scarf" [2]="black haired man in a grey hoodie and torn jeans" [3]="black haired swordsman in a dark blue coat with white fur collar" [4]="black haired swordsman in a black and purple coat" [5]="black haired swordsman in black armor and long torn cape" [6]="black haired swordsman in black and gold armor and long torn cape" [7]="long haired crowned king in black and gold armor and long torn cape")
Q="The ${QUI[$n]}"
CAPE="his clothes flap behind him, "; [ $n -ge 5 ] && CAPE="his single wide solid black cloth cape billows behind him to the right as one large piece of fabric, no strips, no ribbons, "
[ $n = 7 ] && CAPE="his face stays the same, his crown stays on his head, his very long black hair and his huge wide black cloth cape stream far behind him to the right the whole time, large and clearly visible, "
[ $n = 6 ] && CAPE="his face stays the same, his huge wide black cloth cape with purple lining is attached to his shoulders and streams far behind him to the right the whole time, large and clearly visible, "
[ $n = 3 ] && CAPE="his face stays the same, he keeps his long dark blue coat with its thick white fur collar, the long coat tails stream far behind him to the right the whole time, large and dark, "
[ $n = 4 ] && CAPE="his face stays the same, he keeps his long black coat with purple lining, the long coat tails stream far behind him to the right the whole time, large and dark, "
FIN="He holds one long straight rigid bright pink stick like a sword, always in the same hand, the hand on the side nearest to the viewer. His other hand stays empty. Only one stick. Static locked camera, full body always inside the frame, plain flat empty light green background, no shadow, no effects, no sparks, no camera movement, no zoom."
C="2D anime game character attack animation, dynamic full body motion, clothes and hair whipping with the movement."
fin=""; nb=17; de=repos
case $quoi in
  repos) nb=33; T="2D anime game character idle animation. $Q stands calm, chest and shoulders breathe slowly, his clothes and hair wave and flow in the wind, feet stay planted, the pose stays almost the same.";;
  course) nb=33; T="2D anime game character run cycle animation, side view. $Q starts running fast toward the left, running in place like on a treadmill, always staying in the center of the image, leaning forward, long strides, knees high, ${CAPE}the stick stays low in his lowered hand, pointing down and forward, always at the same angle. Continuous repeating run cycle.";;
  haut-1) fin=haut-leve; T="$C $Q raises his near arm forward, the arm that holds the stick, the stick swings up in front of him. His far arm stays down.";;
  haut-1b) de=haut-leve; fin=haut-arme; T="$C $Q keeps raising his near arm, the arm that holds the stick, high above his head, the stick tips back behind his head. His far arm stays down.";;
  boucle) nb=25; T="2D anime game character run cycle animation, side view. $Q is running fast toward the left, running in place like on a treadmill, always staying in the center of the image, leaning forward, long strides, legs alternate, knees high, ${CAPE}the stick stays low in his lowered hand, pointing down and forward, always at the same angle. Seamless looping run cycle.";;
  haut-2) de=haut-arme; fin=haut-frappe; T="$C $Q lunges forward to the left and slashes the stick down hard from above his head in one fast powerful cut.";;
  taille-1) fin=taille-arme; T="$C $Q twists his body back and pulls the stick back to the right, ready to strike.";;
  taille-2) de=taille-arme; fin=taille-frappe; T="$C $Q lunges forward to the left and swings the stick in one fast wide horizontal cut with full body rotation.";;
  estoc-1) fin=estoc-arme; T="$C $Q pulls his elbow back and points the stick forward to the left, ready to thrust.";;
  estoc-2) de=estoc-arme; fin=estoc-frappe; T="$C $Q lunges low and deep forward to the left and thrusts the stick straight ahead, arm fully extended.";;
  *-3) de=${quoi%-3}-frappe; fin=repos; T="$C $Q slowly stands back up, steps back and returns to his calm standing pose, lowering the stick.";;
esac
# La boucle de course part de la dernière image de la course, et y revient
D=$P/$n-$de.png; A2=${fin:+$P/$n-$fin.png}; [ $quoi = boucle ] && D=$(ls $S/$n-course-$graine/0*.png | tail -1) && A2=$D
echo -n "$n $quoi $graine : "; node $A $D $S/$n-$quoi-$graine "$T $FIN" $graine $nb 640 $A2
