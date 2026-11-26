// Brachiosaure géant debout au-dessus de la route : pattes gauches d'un côté, pattes droites de
// l'autre, on passe entre ses pattes sous son ventre. Quand le joueur arrive, il courbe son long
// cou et descend la tête devant le kart pour lui faire coucou (petits hochements), puis la remonte.
// Porté depuis Super Kart Famille (src/brachio.js) : même modèle (sauropode « Brachiosaurus_AR
// card », Zinaida.Kovrova, CC-BY 4.0), même pose et même cou résolu à chaque image.
import { THREE } from '@kit/three.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const BRACHIO = {
  S: 5.0, // mètres par unité du modèle (hanches ~15 m, ventre ≥ 6 m au-dessus de la route)
  large: 1.3, // corps élargi en travers (enjamber la route)
  ecart: 0.62, // rad : cuisses et bras écartés vers l'extérieur
  approche: 96, // m avant les pattes avant : il commence à baisser la tête
  pleine: 70, // m : tête complètement descendue (elle remonte de 36 à 14 m : on passe sous le cou)
  hauteurTete: 8.0, // m : os de la tête au-dessus de la route en coucou
  queue: 0.42, // rad par os : queue enroulée sur le côté, hors de la route (et loin du pont en tronc)
};

const lisse = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** model : modèle préparé (dinos.js, loadDinoModels().sauro) ; iAv : échantillon des pattes avant. */
export function createBrachio({ scene, track, model, iAv }) {
  const { N, step: pas } = track;
  const B = BRACHIO;
  const nPattes = Math.round((3.4 * B.S) / pas); // écart pattes avant / arrière (mesuré : 3,4 unités)
  const iM = (iAv + Math.round(nPattes / 2)) % N;

  // repère : centré sur la route entre les pattes, le dino regarde les karts qui arrivent
  const porteur = new THREE.Group();
  porteur.position.set(track.cx[iM], track.hill[iM], track.cz[iM]);
  porteur.rotation.y = track.ang[iM] + Math.PI;
  scene.add(porteur);
  const objet = new THREE.Group();
  const scn = cloneSkinned(model.scene);
  objet.add(scn);
  porteur.add(objet);
  porteur.updateMatrixWorld(true);

  let modele, invModele, cou, tete, queue;
  const L = [], base = new Map();
  let parametres, solution;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), qd = new THREE.Quaternion();
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), sc = new THREE.Vector3(), pB = new THREE.Vector3();
  const haut = new THREE.Vector3(0, 1, 0), devant = new THREE.Vector3(0, 0, 1);
  const dansModele = (o, cible = m4) => cible.multiplyMatrices(invModele, o.matrixWorld);
  const posModele = (o, cible) => cible.setFromMatrixPosition(dansModele(o));
  function quatModele(o, cible) {
    dansModele(o).decompose(v2, cible, sc);
    return cible;
  }
  /** Tourne l'os d'une rotation r exprimée dans le repère du modèle, puis met à jour ses enfants. */
  function tourner(os, r) {
    quatModele(os.parent, qp);
    q.copy(qp).invert().multiply(r).multiply(qp);
    os.quaternion.premultiply(q);
    os.updateMatrixWorld(true);
  }
  const p0 = new THREE.Vector3();
  function viser(os, versPoint, d) {
    posModele(os, p0);
    v.copy(versPoint).sub(p0).normalize();
    tourner(os, qd.setFromUnitVectors(v, d));
  }

  // ---- préparation : pose « Idle » à 8 s, pattes écartées, corps élargi ----
  {
    modele = scn;
    const mixer = new THREE.AnimationMixer(scn);
    const idle = model.animations.find((c) => c.name === 'Idle');
    if (idle) {
      mixer.clipAction(idle).play();
      mixer.setTime(Math.min(8, idle.duration - 0.01));
    }
    modele.position.set(0, 0, 0);
    modele.scale.set(B.S * B.large, B.S, B.S);
    objet.updateMatrixWorld(true);
    invModele = modele.matrixWorld.clone().invert();
    const os = [];
    modele.traverse((o) => {
      if (o.isBone) os.push(o);
    });
    const trouver = (debut) => os.find((o) => o.name.startsWith(debut));
    cou = Array.from({ length: 9 }, (_, k) => `Bip001_Neck${k + 1}_`).map(trouver);
    tete = trouver('Bip001_Head_');
    queue = ['Bip001_Tail_', ...Array.from({ length: 9 }, (_, k) => `Bip001_Tail${k + 1}_`)].map(trouver);
    mixer.stopAllAction();
    const rz = (a) => new THREE.Quaternion().setFromAxisAngle(devant, a);
    for (const [cote, s] of [['L', 1], ['R', -1]]) {
      for (const [hauteB, basse, pied] of [['Thigh', 'Calf', 'Foot'], ['UpperArm', 'Forearm', 'Hand']]) {
        tourner(trouver(`Bip001_${cote}_${hauteB}_`), rz(s * B.ecart));
        tourner(trouver(`Bip001_${cote}_${basse}_`), rz(-s * B.ecart * 0.45));
        tourner(trouver(`Bip001_${cote}_${pied}_`), rz(-s * B.ecart * 0.55));
      }
    }
    for (const o of os) base.set(o, o.quaternion.clone());
    const chaine = [...cou, tete];
    for (let k = 0; k < cou.length; k++) L.push(posModele(chaine[k + 1], new THREE.Vector3()).distanceTo(posModele(chaine[k], new THREE.Vector3())));
    posModele(cou[0], pB);
    parametres = { psi: 0, a: 1.0, b: -0.07 };
    solution = { a: 1.0, b: -0.07 };
    // sur le sol, centré sur la route entre les quatre pieds
    modele.traverse((o) => {
      if (o.isSkinnedMesh) {
        o.skeleton.update();
        o.computeBoundingBox();
      }
    });
    const boite = new THREE.Box3().setFromObject(modele);
    const pieds = ['Bip001_L_Foot_', 'Bip001_R_Foot_', 'Bip001_L_Hand_', 'Bip001_R_Hand_'].map((n) => trouver(n).getWorldPosition(new THREE.Vector3()));
    const milieu = pieds.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(0.25);
    porteur.worldToLocal(milieu);
    const bas = boite.min.y - porteur.position.y;
    modele.position.set(-milieu.x, -bas, -milieu.z);
    objet.updateMatrixWorld(true);
    invModele.copy(modele.matrixWorld).invert();
  }

  function bout(a, b) {
    let h = 0, y = 0;
    for (let k = 0; k < L.length; k++) {
      const f = a + b * k;
      h += L[k] * Math.cos(f);
      y += L[k] * Math.sin(f);
    }
    return [h, y];
  }
  function resoudre(h, y, depart) {
    let { a, b } = depart;
    const lambda = 0.02, e = 1e-3;
    for (let it = 0; it < 6; it++) {
      const [h0, y0] = bout(a, b), rh = h - h0, ry = y - y0;
      if (rh * rh + ry * ry < 1e-6) break;
      const [ha, ya] = bout(a + e, b), [hb, yb] = bout(a, b + e);
      const J0 = (ha - h0) / e, J1 = (hb - h0) / e, J2 = (ya - y0) / e, J3 = (yb - y0) / e;
      const A11 = J0 * J0 + J2 * J2 + lambda, A12 = J0 * J1 + J2 * J3, A22 = J1 * J1 + J3 * J3 + lambda;
      const g1 = J0 * rh + J2 * ry, g2 = J1 * rh + J3 * ry;
      const det = A11 * A22 - A12 * A12;
      a = Math.min(1.6, Math.max(-1.3, a + (A22 * g1 - A12 * g2) / det));
      b = Math.min(0.08, Math.max(-0.42, b + (A11 * g2 - A12 * g1) / det));
    }
    return { a, b };
  }

  const etat = { t: 0, w: 0, nod: 0, waved: false };
  const events = { coucou: 0 };
  const cible = new THREE.Vector3(), regard = new THREE.Vector3(), dir = new THREE.Vector3(), pk = new THREE.Vector3(), tmp = new THREE.Vector3();

  function update(dt, player) {
    const t = (etat.t += dt);
    let e = (iAv - player.idx + N) % N;
    if (e > N / 2) e -= N;
    const d = e * pas; // m avant les pattes avant (négatif : passé)
    const near = d > -30 && d < B.approche + 10;
    const wv = near ? lisse(B.approche, B.pleine, d) * (1 - lisse(36, 14, d)) : 0;
    etat.w += (wv - etat.w) * Math.min(1, dt * 2.2);
    const w = etat.w;
    if (w > 0.5 && !etat.waved) {
      etat.waved = true;
      events.coucou++;
    }
    if (!near) etat.waved = false;

    for (const o of [...cou, tete, ...queue]) o.quaternion.copy(base.get(o));
    modele.updateWorldMatrix(true, true);
    invModele.copy(modele.matrixWorld).invert();
    for (let k = 0; k < queue.length; k++) tourner(queue[k], qd.setFromAxisAngle(haut, B.queue * (1.6 - k * 0.13) + Math.sin(t * 0.9 - k * 0.45) * 0.035));

    let psi = Math.sin(t * 0.23) * 0.25, a = 1.0 + Math.sin(t * 0.31) * 0.05, b = -0.07;
    if (near && w > 0.001) {
      const s = Math.min(36, Math.max(24, d - 20));
      const j = (iAv - Math.round(s / pas) + N) % N;
      const lat = Math.max(-5, Math.min(5, (player.lat ?? 0) * 0.6));
      cible.set(track.cx[j] + track.nx[j] * lat, track.hill[j] + B.hauteurTete, track.cz[j] + track.nz[j] * lat);
      cible.applyMatrix4(invModele);
      const dx = cible.x - pB.x, dz = cible.z - pB.z;
      solution = resoudre(Math.hypot(dx, dz), cible.y - pB.y, solution);
      psi += (Math.atan2(dx, dz) - psi) * w;
      a += (solution.a - a) * w;
      b += (solution.b - b) * w;
    } else solution = { a: parametres.a, b: parametres.b };
    const r = Math.min(1, dt * 3);
    parametres.psi += (psi - parametres.psi) * r;
    parametres.a += (a - parametres.a) * r;
    parametres.b += (b - parametres.b) * r;

    const chaine = [...cou, tete];
    const cp = Math.cos(parametres.psi), sp = Math.sin(parametres.psi);
    for (let k = 0; k < cou.length; k++) {
      const f = parametres.a + parametres.b * k;
      dir.set(sp * Math.cos(f), Math.sin(f), cp * Math.cos(f));
      viser(cou[k], posModele(chaine[k + 1], pk), dir);
    }
    const fRepos = -0.45;
    dir.set(sp * Math.cos(fRepos), Math.sin(fRepos), cp * Math.cos(fRepos));
    if (near && w > 0.001) {
      regard.set(player.x, player.y + 1.2, player.z).applyMatrix4(invModele);
      regard.sub(posModele(tete, pk)).normalize();
      dir.lerp(regard, w).normalize();
    }
    etat.nod += ((near && d > 30 && d < 80 ? w : 0) - etat.nod) * Math.min(1, dt * 3);
    const hoche = Math.sin(t * 7.5) * 0.22 * etat.nod;
    v.set(dir.z, 0, -dir.x).normalize();
    dir.applyAxisAngle(v, hoche);
    pk.set(0, 1, 0).applyQuaternion(quatModele(tete, q)).add(posModele(tete, tmp));
    viser(tete, pk, dir);
  }

  return { update, events };
}
