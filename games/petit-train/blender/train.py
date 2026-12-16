# Automotrice régionale générique (livrée inventée) : motrice avec cabine à l'avant (-z) et voiture intermédiaire.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *

vide()
P_ = dict(dist=0.35)
Mat('caisse', '#dfe2e2', 0.35, sale=0.18, sol=1.8, **P_)
Mat('bandeau', '#22282e', 0.2, sale=0.05, **P_)
Mat('bleu', '#1f6b60', 0.35, sale=0.12, **P_)
Mat('jaune', '#d9822b', 0.4, sale=0.15, **P_)
Mat('vitre', '#12181d', 0.05, sale=0, ao=0.4, **P_)
Mat('siege', '#3c4a63', 0.5, sale=0.1, ao=0.3, **P_)
Mat('joint', '#17191b', 0.7, sale=0, **P_)
Mat('porte', '#cfd3d4', 0.35, sale=0.1, **P_)
Mat('chassis', '#2c2e30', 0.8, sale=0.5, **P_)
Mat('bogie', '#3a3532', 0.8, sale=0.6, **P_)
Mat('roue', '#6a625c', 0.45, sale=0.5, **P_)
Mat('toit', '#8d9296', 0.6, sale=0.5, **P_)
Mat('phare', '#fff8e2', 0.1, sale=0, ao=0, **P_)
Mat('feu', '#a32020', 0.2, sale=0, ao=0, **P_)
Mat('gris', '#70767b', 0.5, sale=0.4, **P_)

L2 = 13.0
# profil de caisse (demi) : x, y
PROF = [(1.40, 1.05), (1.46, 1.35), (1.46, 3.15), (1.36, 3.62), (1.08, 3.96), (0.6, 4.12)]


def caisse(m, z0, z1):
    """parois et toit entre z0 (avant) et z1 ; chaque côté a sa texture (le nez est à l'avant)"""
    for s in (1, -1):
        q = [(x * s, y) for x, y in PROF] + [(0, 4.16)]
        for i in range(len(q) - 1):
            (xa, ya), (xb, yb) = q[i], q[i + 1]
            f = [(xa, ya, z1), (xa, ya, z0), (xb, yb, z0), (xb, yb, z1)]
            m.f(f if s > 0 else f[::-1], 'caisse' if i < 3 else 'toit', f'p{i}{"d" if s > 0 else "g"}')


def bande(m, s, a0, a1, y0, y1, mat, e=0.004):
    F = Repere((1.46 * s, 0, a1 if s > 0 else a0), (0, 0, -s))
    m.d(F, 0, a1 - a0, y0, y1, 0, e, mat)


def flanc(m, z0, z1, portes, cabine=False):
    for s in (1, -1):
        bande(m, s, z0, z1, 1.36, 1.62, 'bleu')
        bande(m, s, z0 + (0.0 if cabine else 0.4), z1 - 0.4, 2.05, 3.08, 'bandeau', 0.008)
        if cabine:
            bande(m, s, z0 + 0.5, z0 + 1.5, 2.12, 3.02, 'vitre', 0.012)
            bande(m, s, z0 + 1.8, z0 + 2.45, 1.3, 3.1, 'joint', 0.012); bande(m, s, z0 + 1.84, z0 + 2.41, 1.34, 3.06, 'porte', 0.016)
            bande(m, s, z0 + 1.95, z0 + 2.3, 2.2, 2.95, 'vitre', 0.02)
        for zp in portes:  # portes doubles
            bande(m, s, zp - 0.85, zp + 0.85, 1.12, 3.14, 'joint', 0.012)
            for k in (-1, 1):
                a = zp + k * 0.41
                bande(m, s, a - 0.38, a + 0.38, 1.16, 3.1, 'jaune', 0.03)
                bande(m, s, a - 0.27, a + 0.27, 1.95, 2.95, 'vitre', 0.034)
            bande(m, s, zp + 0.92, zp + 1.0, 1.9, 2.05, 'jaune', 0.03)
            bande(m, s, zp - 0.8, zp + 0.8, 1.02, 1.1, 'gris', 0.12)
        z = z0 + (3.0 if cabine else 0.9)  # fenêtres
        while z + 1.5 < z1 - 0.3:
            if all(abs(z + 0.75 - p) > 1.75 for p in portes):
                bande(m, s, z, z + 1.5, 2.12, 3.02, 'vitre', 0.012)
                if R.random() < 0.8:  # dossiers devinés derrière la vitre
                    for q in (0.25, 1.0):
                        bande(m, s, z + q, z + q + 0.3, 2.12, 2.36 + R.random() * 0.12, 'siege', 0.013)
                bande(m, s, z + 0.02, z + 1.48, 2.74, 2.765, 'joint', 0.016)
                z += 1.62
            else:
                z += 0.1


def bogie(m, zc):
    m.boite(-1.15, 1.15, 0.5, 0.95, zc - 1.75, zc + 1.75, 'bogie', cle='bog', sans=('haut',))
    F = Repere((1.15, 0, zc + 1.75), (0, 0, -1))
    for a in (0.5, 3.0):
        m.d(F, a - 0.16, a + 0.16, 0.5, 0.82, 0, 0.16, 'gris')
    m.d(F, 1.3, 2.2, 0.55, 0.95, 0, 0.12, 'gris')
    for s in (1, -1):
        for z in (zc - 1.25, zc + 1.25):  # roues
            n, r, x = 14, 0.46, 1.17 * s
            q = [(x, 0.46 + r * math.sin(2 * math.pi * i / n), z - s * r * math.cos(2 * math.pi * i / n)) for i in range(n)]
            m.f(q, 'roue', 'roue' + ('d' if s > 0 else 'g'))


def dessous(m, z0, z1):
    for i, (a, b) in enumerate(((z0 + 6.2, z0 + 10.5), (z0 + 11, z1 - 11), (z1 - 10.5, z1 - 6.2))):
        m.boite(-1.3, 1.3, 0.42, 1.06, a, b, 'chassis', cle=f'cof{i}', sans=('haut',))
        F = Repere((1.3, 0, b), (0, 0, -1))
        n = int((b - a) / 0.9)
        for k in range(n):
            m.d(F, k * (b - a) / n + 0.06, (k + 1) * (b - a) / n - 0.06, 0.5, 0.98, 0, 0.03, 'gris' if k % 3 else 'chassis')
    for q in ([(-1.4, 1.05, z0), (1.4, 1.05, z0), (1.4, 1.05, z1), (-1.4, 1.05, z1)],):
        m.uni(q, 'chassis')


def toiture(m, zs):
    for i, (z, l) in enumerate(zs):
        m.boite(-0.75, 0.75, 4.1, 4.42, z - l / 2, z + l / 2, 'toit', cle=f'clim{i}')
        for k in (-0.3, 0.3):
            m.hboite(-0.3, 0.3, 4.42, 4.43, z + k * l - 0.3, z + k * l + 0.3, 'joint')


def soufflet(m, z, s):
    f = [(x, y, z) for x, y in PROF] + [(-x, y, z) for x, y in PROF[::-1]]
    m.f(f if s > 0 else f[::-1], 'caisse', 'bout')
    m.uboite(-0.72, 0.72, 1.1, 3.3, min(z, z + 0.2 * s), max(z, z + 0.2 * s), 'joint')


# voiture intermédiaire
v = Modele('voiture')
caisse(v, -L2, L2); flanc(v, -L2, L2, (-6.5, 6.5)); dessous(v, -L2, L2); toiture(v, ((-7, 3.4), (7, 3.4)))
bogie(v, -9.2); bogie(v, 9.2); soufflet(v, L2, 1); soufflet(v, -L2, -1)

# motrice : nez incliné à l'avant (-z)
c = Modele('motrice')
ZN = -L2 + 1.5
caisse(c, ZN, L2); flanc(c, ZN, L2, (-6.0, 6.5), True); dessous(c, -L2 + 0.6, L2); toiture(c, ((-5, 2.4), (8, 3.4)))
bogie(c, -9.2); bogie(c, 9.2); soufflet(c, L2, 1)
# nez : bouclier bas, pare-brise incliné, calotte raccordée au profil du toit
zt, zh = ZN - 1.25, ZN - 0.75
c.f([(1.28, 0.85, zt), (-1.28, 0.85, zt), (-1.28, 2.0, zt), (1.28, 2.0, zt)], 'bleu', 'bas')
F = Repere((1.28, 0, zt), (-1, 0, 0))
c.d(F, 0.0, 2.56, 1.75, 2.0, 0, 0.02, 'jaune')
for a, k in ((0.12, 0), (1.94, 1)):
    c.d(F, a, a + 0.5, 1.32, 1.6, 0, 0.03, 'joint')
    p, f = (0.05, 0.31) if k == 0 else (0.23, 0.05)
    c.d(F, a + p, a + p + 0.22, 1.36, 1.56, 0, 0.04, 'phare'); c.d(F, a + f, a + f + 0.14, 1.36, 1.56, 0, 0.04, 'feu')
c.d(F, 0.85, 1.71, 0.88, 1.2, 0, 0.12, 'joint')
c.f([(1.28, 2.0, zt), (-1.28, 2.0, zt), (-1.3, 3.12, zh), (1.3, 3.12, zh)], 'bandeau', 'pb')
n0 = Vector((0, 0.5, -1.12)).normalized()
w = lambda x, t, e: (x, 2.0 + 1.12 * t + n0.y * e, zt + 0.5 * t + n0.z * e)
c.h([w(1.12, 0.08, 0.02), w(-1.12, 0.08, 0.02), w(-1.1, 0.92, 0.02), w(1.1, 0.92, 0.02)], 'vitre')
for x in (-0.5, 0.5):
    c.h([w(x + 0.02, 0.1, 0.04), w(x - 0.02, 0.1, 0.04), w(x - 0.32, 0.75, 0.04), w(x - 0.28, 0.75, 0.04)], 'joint')
H_ = list(PROF[2:]) + [(0, 4.16)]
BAS = [(1.3, 3.12, zh), (1.0, 3.3, ZN - 0.68), (0.8, 3.4, ZN - 0.62), (0.4, 3.46, ZN - 0.6), (0, 3.48, ZN - 0.59)]
for s in (1, -1):
    c0 = 'd' if s > 0 else 'g'
    M_ = lambda q: [(p[0] * s, p[1], p[2]) for p in q]
    O = lambda q: q if s > 0 else q[::-1]
    c.f(O(M_([(1.4, 1.05, ZN), (1.28, 0.85, zt), (1.28, 2.0, zt), (1.46, 2.0, ZN)])), 'caisse', 'r1' + c0)
    c.f(O(M_([(1.46, 2.0, ZN), (1.28, 2.0, zt), (1.3, 3.12, zh), (1.46, 3.15, ZN)])), 'bandeau', 'r2' + c0)
    for i in range(4):
        c.f(O(M_([(H_[i][0], H_[i][1], ZN), BAS[i], BAS[i + 1], (H_[i + 1][0], H_[i + 1][1], ZN)])), 'caisse', f'cal{i}{c0}')
c.f([BAS[0]] + [(-p[0], p[1], p[2]) for p in BAS[:-1]] + [BAS[4], BAS[3], BAS[2], BAS[1]], 'bandeau', 'frontal')
c.hboite(-0.16, 0.16, 3.18, 3.34, ZN - 0.85, ZN - 0.6, 'phare')
atlas('train', [c, v], 2048, dist=0.7, ext=0.3)
