# Bâtiments voyageurs de la ligne, d'après photos (vues sur Wikimedia Commons, non reprises) et emprises OpenStreetMap :
# Saint-Ghislain, Péruwelz, Jemappes (néo-Renaissance flamande, 1889-1899), Quaregnon, Blaton, Antoing, hall de Mons.
# Repère : z = le long des voies, +x = côté quai. Les travées répétées partagent la même zone de texture.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *

vide()
G = dict(dist=1.6)
Mat('brique', '#9d4b38', 0.9, 'brique', '#853c2d', '#b09c8e', sale=0.3, sol=1.2)
Mat('briqueF', '#5d3a32', 0.9, 'brique', '#4c2e28', '#8b8078', sale=0.35, sol=1.2)
Mat('briqueJ', '#b99a68', 0.9, 'brique', '#a48555', '#8d7c62', sale=0.3, sol=1)
Mat('blanc', '#ded8c9', 0.7, sale=0.25, dist=0.5)
Mat('bleue', '#858c92', 0.75, 'pierre', '#767d84', '#5a6066', sale=0.35, dist=0.5, sol=0.8)
Mat('ardoise', '#565f6a', 0.55, 'ardoise', '#454d57', '#2b3036', sale=0.35, **G)
Mat('tuile', '#9c5a42', 0.85, 'tuile', '#7f4633', '#4a2a20', sale=0.4, **G)
Mat('vitre', '#1c262e', 0.08, sale=0, ao=0.6, dist=0.4)
Mat('vitreC', '#7d96a3', 0.1, sale=0.05, ao=0.5, dist=0.8)
Mat('bleuf', '#1c2c4d', 0.45, sale=0.12, dist=0.4)
Mat('bleuc', '#3f9fc0', 0.75, sale=0.25, dist=0.5, sol=0.8)
Mat('bleup', '#1f58a0', 0.55, sale=0.15, dist=0.4)
Mat('rouge', '#9e2a26', 0.5, sale=0.15, dist=0.4)
Mat('zinc', '#878d92', 0.45, sale=0.3, dist=0.5)
Mat('fer', '#2c3034', 0.5, sale=0.1, dist=0.4)
Mat('betonc', '#b9b6ac', 0.85, sale=0.5, dist=0.8, sol=1)
Mat('panneau', '#e2e0d8', 0.6, sale=0.25, dist=0.5, sol=0.8)
Mat('boisf', '#6b4733', 0.6, sale=0.2, dist=0.4)
Mat('acierb', '#e9ebea', 0.4, sale=0.1, dist=1.5)
Mat('gravier', '#6f6c66', 0.95, sale=0.5)

DROITE = lambda q, z1: Repere((q, 0, z1), (0, 0, -1))
GAUCHE = lambda q, z0: Repere((-q, 0, z0), (0, 0, 1))
ARRIERE = lambda q, z1: Repere((-q, 0, z1), (1, 0, 0))
AVANT = lambda q, z0: Repere((q, 0, z0), (-1, 0, 0))


def mur(m, F, L, H, n, schema, mat, pre, dessin, y0=0.0):
    """mur en n travées ; une seule cuisson par type de travée"""
    w = L / n
    for i in range(n):
        k = schema[i % len(schema)]
        cle = f'{pre}{k}{w:.1f}'  # même largeur = même texture
        neuf = (m.nom, cle) not in faits
        faits.add((m.nom, cle))
        a = i * w
        m.f([F.p(a, y0), F.p(a + w, y0), F.p(a + w, H), F.p(a, H)], mat, cle, hi=neuf)
        if neuf:
            dessin(m, F, a, w, H, k)


faits = set()


def arquee(m, F, a, y, w, hd, cadre, vit='vitre', croix=True):
    m.arc(F, a, y, w, hd, 0.03, vit, 0.24, 'blanc', n=8)
    for e in (-w / 2, w / 2 - 0.07, -0.035):
        m.d(F, a + e, a + e + 0.07, y, y + hd + (0 if abs(e) > 0.1 else w / 2 - 0.03), 0.03, 0.1, cadre)
    m.d(F, a - w / 2, a + w / 2, y + hd - 0.04, y + hd + 0.05, 0.03, 0.1, cadre)
    m.d(F, a - w / 2 - 0.2, a + w / 2 + 0.2, y - 0.16, y, 0, 0.16, 'bleue')
    m.d(F, a - 0.13, a + 0.13, y + hd + w / 2 - 0.05, y + hd + w / 2 + 0.42, 0, 0.24, 'blanc')


def travee(cadre):
    """travée de 1890 : soubassement en pierre bleue, bandes blanches, baie en plein cintre, corniche"""
    def dessin(m, F, a, w, H, k):
        c = a + w / 2
        etages = 1 if H < 7 else 2 if H < 10 else 3
        for y in [0.95 + 1.12 * i for i in range(int((H - 1.2) / 1.12))]:
            m.d(F, a, a + w, y, y + 0.17, 0, 0.035, 'blanc')
        m.d(F, a, a + w, 0, 0.8, 0, 0.1, 'bleue')
        m.d(F, a, a + w, H - 0.75, H - 0.55, 0, 0.1, 'blanc')
        for i in range(int(w / 0.5)):
            m.d(F, a + i * 0.5 + 0.1, a + i * 0.5 + 0.32, H - 0.55, H - 0.25, 0, 0.2, 'blanc')
        m.d(F, a, a + w, H - 0.25, H, 0, 0.32, 'zinc')
        ww = min(1.5, w * 0.46)
        if k == 'p':
            m.arc(F, c, 0.1, ww + 0.1, 2.7, 0.03, 'vitre', 0.26, 'blanc')
            for s in (-1, 1):
                m.d(F, c + s * ww / 4 - ww / 4 + 0.03, c + s * ww / 4 + ww / 4 - 0.03, 0.1, 2.5, 0.03, 0.1, cadre)
                m.d(F, c + s * ww / 4 - ww / 4 + 0.16, c + s * ww / 4 + ww / 4 - 0.16, 1.1, 2.3, 0.1, 0.12, 'vitre')
            m.d(F, c - ww / 2, c + ww / 2, 2.5, 2.68, 0.03, 0.14, cadre)
        elif k != 'm':
            arquee(m, F, c, 1.25, ww, 1.75, cadre)
        for e in range(1, etages):
            y = 1.25 + e * 3.55
            m.d(F, a, a + w, y - 0.85, y - 0.6, 0, 0.14, 'blanc')
            if k == 'm':
                continue
            for s in ((-0.5, 0.5) if w > 3.6 else (0,)):
                arquee(m, F, c + s * 1.5, y, 1.0, 1.15, cadre)
    return dessin


def toiture(m, x, z0, z1, y, h, mat, cle, n, croupe=(0, 0), deb=0.35):
    """toit à deux pans en n longueurs ; croupe = longueur du pan coupé à chaque bout"""
    p = h / x
    X, Y = x + deb, y - deb * p
    a, b = z0 - 0.3, z1 + 0.3
    c0, c1 = croupe
    ra, rb = a + c0, b - c1
    zs = [ra + (rb - ra) * i / n for i in range(n + 1)]
    for i in range(n):
        neuf = i == 0
        m.f([(X, Y, zs[i + 1]), (X, Y, zs[i]), (0, y + h, zs[i]), (0, y + h, zs[i + 1])], mat, cle + 'P', hi=neuf, ech=0.55)
        m.f([(-X, Y, zs[i]), (-X, Y, zs[i + 1]), (0, y + h, zs[i + 1]), (0, y + h, zs[i])], mat, cle + 'P', hi=False, ech=0.55)
    if c0:
        m.f([(X, Y, a), (-X, Y, a), (0, y + h, ra)], mat, cle + 'C', ech=0.55)
        m.f([(X, Y, ra), (X, Y, a), (0, y + h, ra)], mat, cle + 'c', ech=0.55); m.f([(-X, Y, a), (-X, Y, ra), (0, y + h, ra)], mat, cle + 'd', ech=0.55)
    if c1:
        m.f([(-X, Y, b), (X, Y, b), (0, y + h, rb)], mat, cle + 'C', ech=0.55)
        m.f([(X, Y, b), (X, Y, rb), (0, y + h, rb)], mat, cle + 'e', ech=0.55); m.f([(-X, Y, rb), (-X, Y, b), (0, y + h, rb)], mat, cle + 'g', ech=0.55)
    for f in ([(X, Y, b), (X, Y, a), (X, Y - 0.22, a), (X, Y - 0.22, b)], [(-X, Y, a), (-X, Y, b), (-X, Y - 0.22, b), (-X, Y - 0.22, a)]):
        m.uni(f[::-1], 'zinc')


def faitage(m, z0, z1, y, x=0.0, pas=0.8):
    """crête en fer forgé"""
    n = max(2, int((z1 - z0) / pas))
    m.barre((x, y + 0.45, z0), (x, y + 0.45, z1), 0.05, 'fer')
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        m.barre((x, y, z), (x, y + (0.9 if i in (0, n) else 0.62), z), 0.05, 'fer')


def pavillon(m, q, z0, z1, H, h, cle, plat=1.6, arc=True, cadre='bleuf'):
    """pavillon central : grande baie, pignon sur chaque façade, haut toit tronqué à crête"""
    L = z1 - z0
    c = L / 2
    def fac(m, F, a, w, H, k):
        for y in [0.95 + 1.12 * i for i in range(int((H - 1.0) / 1.12))]:
            m.d(F, a, a + w, y, y + 0.17, 0, 0.035, 'blanc')
        m.d(F, a, a + w, 0, 0.8, 0, 0.12, 'bleue')
        m.d(F, a, a + w, H - 0.3, H, 0, 0.3, 'blanc')
        for e in (0, w - 0.7):
            for j in range(int(H / 0.7)):
                m.d(F, a + e + (0 if j % 2 else 0.1), a + e + (0.7 if j % 2 else 0.6), j * 0.7, j * 0.7 + 0.45, 0, 0.12, 'blanc')
        for s in (-1, 0, 1):
            g = a + w / 2 + s * min(3.2, w / 4)
            m.arc(F, g, 0.1, 1.9 if s == 0 else 1.5, 3.1, 0.03, 'vitre', 0.3, 'blanc')
            m.d(F, g - 0.75, g + 0.75, 0.1, 2.5, 0.03, 0.09, cadre)
            for t in (-0.36, 0.36):
                m.d(F, g + t - 0.26, g + t + 0.26, 1.0, 2.3, 0.09, 0.11, 'vitre')
            m.d(F, g - 0.75, g + 0.75, 2.5, 2.68, 0.03, 0.14, cadre)
        if H > 6.5:
            for s in (-1, 0, 1):
                arquee(m, F, a + w / 2 + s * min(3.2, w / 4), 5.4, 1.2, 0.9, cadre)
    mur(m, DROITE(q, z1), L, H, 1, 'a', 'brique', cle, fac)
    mur(m, GAUCHE(q, z0), L, H, 1, 'a', 'brique', cle, fac)
    for F in (ARRIERE(q, z1), AVANT(q, z0)):
        m.f([F.p(0, 0), F.p(2 * q, 0), F.p(2 * q, H), F.p(0, H)], 'brique', cle + 'S')
    # toit tronqué
    X, zc, t = q + 0.35, (z0 + z1) / 2, plat
    Z = L / 2 + 0.35
    T = [(t, H + h, zc + Z * 0.38), (t, H + h, zc - Z * 0.38), (-t, H + h, zc - Z * 0.38), (-t, H + h, zc + Z * 0.38)]
    K = [(X, H, zc + Z), (X, H, zc - Z), (-X, H, zc - Z), (-X, H, zc + Z)]
    for i, k in enumerate(('a', 'b', 'a', 'b')):
        j = (i + 1) % 4
        m.f([K[i], K[j], T[j], T[i]], 'ardoise', cle + 'T' + k, ech=0.6)
    m.f([T[3], T[0], T[1], T[2]], 'zinc', cle + 'H')
    for x in (t, -t):
        faitage(m, zc - Z * 0.38, zc + Z * 0.38, H + h, x)
    for z in (-1, 1):
        m.barre((-t, H + h + 0.45, zc + z * Z * 0.38), (t, H + h + 0.45, zc + z * Z * 0.38), 0.05, 'fer')
    m.barre((0, H + h, zc), (0, H + h + 2.6, zc), 0.09, 'fer')
    for F in (DROITE(q, z1), GAUCHE(q, z0)):
        pignon(m, F, c, L * 0.62, H, h * 0.72, cle + 'G', arc=arc)


def pignon(m, F, a, w, y, h, cle, pas=0, prof=4.5, arc=True, mat='brique'):
    """pignon de façade à rampants de pierre, boules au sommet, petit toit derrière"""
    e = 0.25
    r = w / 2
    if pas:  # à redents
        pts = [(a - r, y), (a + r, y)]
        for i in range(pas):
            x = r * (1 - i / pas)
            pts += [(a + x, y + h * (i + 1) / pas)] if i == 0 else [(a + x, y + h * i / pas), (a + x, y + h * (i + 1) / pas)]
        g = [(2 * a - x, v) for x, v in pts[2:]][::-1]
        pts += g
    else:
        pts = [(a - r, y), (a + r, y), (a + r, y + 0.7), (a + 0.5, y + h), (a - 0.5, y + h), (a - r, y + 0.7)]
    neuf = (m.nom, cle) not in faits
    faits.add((m.nom, cle))
    m.f([F.p(x, v, e) for x, v in pts], mat, cle, hi=neuf)
    if neuf:
        n = len(pts)
        for i in range(1, n):  # couronnement
            (x0, v0), (x1, v1) = pts[i], pts[(i + 1) % n]
            if i == n - 1 and not pas:
                pass
            L = math.hypot(x1 - x0, v1 - v0)
            if L < 0.05:
                continue
            nx, nv = -(v1 - v0) / L * 0.28, (x1 - x0) / L * 0.28
            m.h([F.p(x0 + nx, v0 + nv, e + 0.1), F.p(x0, v0, e + 0.1), F.p(x1, v1, e + 0.1), F.p(x1 + nx, v1 + nv, e + 0.1)], 'blanc')
        m.d(F, a - r, a + r, y - 0.05, y + 0.22, e, e + 0.2, 'blanc')
        for k in (0.3, 0.55):
            x = r * (1 - k) * 0.95
            m.d(F, a - x, a + x, y + h * k, y + h * k + 0.16, e, e + 0.05, 'blanc')
        if arc:
            m.arc(F, a, y + 0.6, min(2.2, w * 0.3), h * 0.22, e + 0.03, 'vitre', 0.28, 'blanc')
            m.d(F, a - 0.05, a + 0.05, y + 0.6, y + 0.6 + h * 0.22 + min(1.1, w * 0.15), e + 0.03, e + 0.1, 'blanc')
        else:
            arquee(m, F, a, y + 0.5, 1.0, 0.8, 'bleuf')
    # tranche et petit toit
    P = F.p
    for s in (1, -1):
        b0, b1, t1, t0 = P(a + s * r, y + (0.2 if not pas else 0), e - 0.02), P(a + s * r, y + (0.2 if not pas else 0), -prof), P(a, y + h - 0.45, -prof), P(a, y + h - 0.45, e - 0.02)
        q = [b0, b1, t1, t0]
        m.f(q if s > 0 else q[::-1], 'ardoise', f'{cle}R{s}', ech=0.5)
        c = [P(a + s * r, y - 0.05, e), P(a + s * r, y - 0.05, -0.5), P(a + s * r, y + 0.7, -0.5), P(a + s * r, y + 0.7, e)]
        m.uni(c if s > 0 else c[::-1], 'blanc')
        # dos du pignon au-dessus du toit
    m.uni([P(x, v, e - 0.16) for x, v in pts[::-1]], 'blanc')
    for x, v in ((a - r, y + 0.7), (a + r, y + 0.7), (a, y + h)):
        o = P(x, v, e - 0.1)
        m.barre(o, (o[0], o[1] + 0.75, o[2]), 0.34, 'blanc', 0.12)


def marquise(m, x0, x1, y0, y1, z0, z1, mat, n, toit='vitreC'):
    q = [(x0, y0, z1), (x1, y1, z1), (x1, y1, z0), (x0, y0, z0)]
    m.uni(q, toit); m.uni(q[::-1], 'zinc')
    m.uboite(x1 - 0.06, x1 + 0.06, y1 - 0.35, y1 + 0.08, z0, z1, mat)
    for z in (z0, z1):
        m.uni([(x0, y0 - 0.5, z), (x1, y1 - 0.35, z), (x1, y1 + 0.05, z), (x0, y0, z)][::(1 if z == z1 else -1)], mat)
    for i in range(n):
        z = z0 + 0.5 + (z1 - z0 - 1) * i / (n - 1)
        m.barre((x1 - 0.5, 0, z), (x1 - 0.5, y1 - 0.1, z), 0.16, mat)
        m.barre((x0, y0 - 0.12, z), (x1, y1 - 0.12, z), 0.12, mat)
        m.barre((x1 - 0.5, y1 - 1.1, z), (x1 - 1.5, y1 - 0.1, z), 0.08, mat)


def cheminee(m, x, z, y0, y1):
    m.boite(x - 0.4, x + 0.4, y0, y1, z - 0.65, z + 0.65, 'brique', cle='chem', haut='zinc')
    m.uboite(x - 0.5, x + 0.5, y1 - 0.5, y1 - 0.25, z - 0.75, z + 0.75, 'blanc')


def aile(m, q, z0, z1, H, h, n, quai, rue, cle, dessin, bouts=(True, True), pign=(True, True), nt=None):
    L = z1 - z0
    mur(m, DROITE(q, z1), L, H, n, quai, 'brique', cle, dessin)
    mur(m, GAUCHE(q, z0), L, H, n, rue, 'brique', cle, dessin)
    toiture(m, q, z0, z1, H, h, 'ardoise', cle + 'T', nt or max(1, round(L / 9)))
    for F, b, g in ((AVANT(q, z0), bouts[0], pign[0]), (ARRIERE(q, z1), bouts[1], pign[1])):
        if not b:
            continue
        mur(m, F, 2 * q, H, 3, 'fff' if b is True else b, 'brique', cle + 'x', dessin)
        if g:
            m.f([F.p(0, H), F.p(2 * q, H), F.p(q, H + h)], 'brique', cle + 'xg')
            r = [(0, H), (q, H + h), (2 * q, H)]
            for (xa, va), (xb, vb) in zip(r, r[1:]):
                m.h([F.p(xa, va, 0.1), F.p(xb, vb, 0.1), F.p(xb, vb + 0.35, 0.1), F.p(xa, va + 0.35, 0.1)], 'blanc')


liste = []
# ---------- Saint-Ghislain (78,4 x 12,8) ----------
m = Modele('saint_ghislain', 1.0)
q = 6.4
T = travee('bleuf')
aile(m, q, -32, -8.5, 5.6, 4.0, 6, 'fpffpf', 'fpfffp', 'A', T, bouts=(False, False))
aile(m, q, 8.5, 22, 5.6, 4.0, 3, 'fpf', 'pff', 'A', T, bouts=(False, False))
# petit pavillon de bout
aile(m, 5.6, -39.2, -32, 4.6, 3.2, 2, 'fp', 'ff', 'D', T, bouts=(True, False))
F = AVANT(q, -32); m.f([F.p(0, 0), F.p(2 * q, 0), F.p(2 * q, 5.6), F.p(q, 9.6), F.p(0, 5.6)], 'brique', 'bout')
pavillon(m, q + 0.5, -8.5, 8.5, 8.6, 6.6, 'P')
# maison du chef de gare : 3 niveaux, pignons à redents, tour d'angle
aile(m, q, 22, 35.6, 10.4, 5.2, 3, 'fpf', 'fpf', 'M', T, bouts=(True, True))
aile(m, q - 1, 35.6, 39.2, 7.4, 3.4, 1, 'f', 'f', 'N', T, bouts=(False, True))
pignon(m, GAUCHE(q, 22), 6.8, 6.4, 10.4, 5.6, 'Mg', pas=5, arc=False)
pignon(m, DROITE(q, 35.6), 4.2, 5.4, 10.4, 5.0, 'Mh', pas=5, arc=False)
t = 1.9
for F, k in ((Repere((q + 0.5, 0, 35.6), (0, 0, -1)), 'a'), (Repere((q + 0.5 - 2 * t, 0, 35.6 - 2 * t), (0, 0, 1)), 'a'), (Repere((q + 0.5, 0, 35.6 - 2 * t), (-1, 0, 0)), 'a'), (Repere((q + 0.5 - 2 * t, 0, 35.6), (1, 0, 0)), 'a')):
    mur(m, F, 2 * t, 14.2, 1, k, 'brique', 'tour', T)
m.tour(q + 0.5 - t, 35.6 - t, t * 1.62, 14.2, 18.4, 'ardoise', 0.75, n=4, cle='fl')
m.tour(q + 0.5 - t, 35.6 - t, 0.7, 18.4, 19.7, 'vitre', n=8, cle='lan')
m.tour(q + 0.5 - t, 35.6 - t, 0.95, 19.7, 22.2, 'ardoise', 0, n=8, cle='fle')
m.barre((q + 0.5 - t, 22, 35.6 - t), (q + 0.5 - t, 23.6, 35.6 - t), 0.07, 'fer')
for z in (-27, -14, 13.5):
    cheminee(m, -1.2, z, 8, 11)
cheminee(m, 0, 24, 14, 17.4); cheminee(m, 0, 33.6, 14, 17.4)
marquise(m, q, q + 4.4, 4.5, 4.0, -30, 20, 'bleuf', 11)
liste.append(m)

# ---------- Péruwelz (65 x 13,7) ----------
m = Modele('peruwelz', 1.0)
q = 6.0
T = travee('rouge')
aile(m, q, -24, -6.5, 5.4, 3.8, 5, 'fpfpf', 'ffpff', 'A', T, bouts=(False, False))
aile(m, q, 6.5, 24, 5.4, 3.8, 5, 'fpfpf', 'ffpff', 'A', T, bouts=(False, False))
pavillon(m, q + 0.85, -6.5, 6.5, 8.2, 6.8, 'P', plat=1.3, cadre='rouge')
for a, b in ((-32.5, -24), (24, 32.5)):
    aile(m, q + 0.4, a, b, 8.2, 4.4, 2, 'fp', 'ff', 'W', T, bouts=(True, True))
    pignon(m, DROITE(q + 0.4, b), 4.25, 6.0, 8.2, 4.6, 'Wg', arc=False); pignon(m, GAUCHE(q + 0.4, a), 4.25, 6.0, 8.2, 4.6, 'Wg', arc=False)
    cheminee(m, 0.2, (a + b) / 2 + 3, 11, 14.2)
cheminee(m, -1, -14, 8, 10.8); cheminee(m, -1, 14, 8, 10.8)
marquise(m, q, q + 3.6, 4.4, 3.9, -22, -7.5, 'rouge', 5); marquise(m, q, q + 3.6, 4.4, 3.9, 7.5, 22, 'rouge', 5)
liste.append(m)

# ---------- Jemappes (58,7 x 12,7) ----------
m = Modele('jemappes', 1.0)
q = 5.9
T = travee('bleuf')
aile(m, q, -18, -5.5, 5.4, 4.2, 4, 'fpff', 'pfff', 'A', T, bouts=(False, False))
aile(m, q, 5.5, 22, 5.4, 4.2, 5, 'ffpff', 'ffpff', 'A', T, bouts=(False, False))
pavillon(m, q + 0.45, -5.5, 5.5, 6.4, 7.4, 'P', plat=1.3)
aile(m, q + 0.2, -29.3, -18, 8.6, 5.0, 3, 'fpf', 'pff', 'M', T, bouts=(True, True))
pignon(m, GAUCHE(q + 0.2, -29.3), 3.6, 6.2, 8.6, 5.0, 'Mg', arc=False); pignon(m, DROITE(q + 0.2, -18), 3.6, 6.2, 8.6, 5.0, 'Mg', arc=False)
aile(m, q + 0.2, 22, 29.3, 5.4, 4.4, 2, 'fp', 'ff', 'E', T, bouts=(False, True))
pignon(m, GAUCHE(q + 0.2, 22), 3.65, 5.6, 5.4, 4.4, 'Eg', arc=False); pignon(m, DROITE(q + 0.2, 29.3), 3.65, 5.6, 5.4, 4.4, 'Eg', arc=False)
cheminee(m, 0, -28, 12, 15.6); cheminee(m, 0, -19.2, 12, 15.6); cheminee(m, 1, 14, 8, 11)
liste.append(m)


# ---------- Quaregnon (34,5 x 7,4) : 1978, toit plat ----------
def moderne(m, F, a, w, H, k):
    m.d(F, a, a + 0.28, 0, H, 0, 0.2, 'betonc')
    m.d(F, a, a + w, H - 0.5, H, 0, 0.35, 'betonc')
    if k == 'v':
        m.d(F, a + 0.28, a + w, 0.9, H - 0.5, 0, 0.04, 'vitre'); m.d(F, a + 0.28, a + w, 0.1, 0.9, 0, 0.05, 'bleup')
        for t in (0.35, 0.68):
            m.d(F, a + w * t, a + w * t + 0.07, 0.9, H - 0.5, 0, 0.09, 'zinc')
    elif k == 'p':
        m.d(F, a + 0.28, a + w, 2.3, H - 0.5, 0, 0.04, 'vitre')
        for i in range(2):
            m.d(F, a + 0.34 + i * (w - 0.3) / 2, a + 0.22 + (i + 1) * (w - 0.3) / 2, 0.1, 2.25, 0, 0.05, 'panneau')
    elif k == 'o':
        m.d(F, a + w / 2 - 0.9, a + w / 2 + 0.9, 0.05, 2.4, 0, 0.04, 'vitre')
        for t in (-0.95, -0.04, 0.87):
            m.d(F, a + w / 2 + t, a + w / 2 + t + 0.08, 0.05, 2.45, 0, 0.1, 'bleup')


m = Modele('quaregnon', 1.0)
q = 3.5
mur(m, DROITE(q, 9), 26, 3.6, 8, 'ppvpovpp', 'betonc', 'A', moderne)
mur(m, GAUCHE(q, -17), 26, 3.6, 8, 'pvppovpp', 'betonc', 'A', moderne)
m.boite(-q, q, 0, 4.0, 9, 17.2, 'briqueJ', cle='J', sans=('bas', 'haut'))
F = ARRIERE(q, -17); F = AVANT(q, -17); m.f([F.p(0, 0), F.p(2 * q, 0), F.p(2 * q, 3.6), F.p(0, 3.6)], 'briqueJ', 'bt')
for F in (DROITE(q, 17.2), GAUCHE(q, 9)):
    m.d(F, 3, 5.4, 0.05, 2.6, 0, 0.05, 'vitre'); m.d(F, 4.15, 4.25, 0.05, 2.6, 0, 0.1, 'boisf')
m.uboite(-q - 0.5, q + 0.9, 3.6, 3.85, -17.2, 9, 'betonc')
m.uboite(-q - 1.4, q + 1.6, 4.0, 4.75, 8.4, 17.25, 'bleup')
for x in (-q - 1.1, q + 1.3):
    for z in (9.2, 16.6):
        m.uboite(x - 0.15, x + 0.15, 0, 4, z - 0.15, z + 0.15, 'betonc')
m.boite(-1.6, 0.2, 0, 5.6, -15.5, -13.2, 'bleue', cle='chm', haut='fer')
liste.append(m)


# ---------- Blaton (50 x 13,8) : 1960, long toit de tuiles à croupes ----------
def blaton(m, F, a, w, H, k):
    m.d(F, a, a + w, 0, 1.15, 0, 0.06, 'brique'); m.d(F, a, a + w, 1.15, 1.25, 0, 0.1, 'panneau')
    c = a + w / 2
    if k == 'f':
        m.d(F, c - 1.2, c + 1.2, 1.4, 2.9, 0, 0.03, 'vitre')
        for e in (-1.25, -0.4, 0.33, 1.18):
            m.d(F, c + e, c + e + 0.07, 1.4, 2.9, 0.03, 0.08, 'bleup')
        m.d(F, c - 1.25, c + 1.25, 2.35, 2.42, 0.03, 0.08, 'bleup'); m.d(F, c - 1.4, c + 1.4, 1.25, 1.4, 0, 0.14, 'panneau')
    elif k == 'p':
        m.d(F, a, a + w, 0, H, 0, 0.05, 'brique')
        m.d(F, c - 1.3, c + 1.3, 0.05, 2.9, 0.05, 0.08, 'vitre')
        for e in (-1.35, -0.45, 0.4, 1.28):
            m.d(F, c + e, c + e + 0.09, 0.05, 2.9, 0.08, 0.14, 'bleup')
        m.d(F, c - 1.3, c + 1.3, 0.05, 0.7, 0.08, 0.12, 'bleup'); m.d(F, c - 1.9, c + 1.9, 2.95, 3.5, 0.05, 0.2, 'bleuf')


m = Modele('blaton', 1.0)
q = 5.6
mur(m, DROITE(q, 24), 48, 3.7, 10, 'ffpfffpfff', 'bleuc', 'A', blaton)
mur(m, GAUCHE(q, -24), 48, 3.7, 10, 'fffpffffpf', 'bleuc', 'A', blaton)
for F in (AVANT(q, -24), ARRIERE(q, 24)):
    mur(m, F, 2 * q, 3.7, 2, 'ff', 'bleuc', 'A', blaton)
toiture(m, q, -24, 24, 3.95, 4.2, 'tuile', 'T', 4, croupe=(6, 6), deb=1.25)
for s in (1, -1):
    m.uboite(min(s * 6.83, s * 6.93), max(s * 6.83, s * 6.93), 2.9, 3.2, -24.4, 24.4, 'bleup'); m.uboite(-6.9, 6.9, 2.9, 3.2, s * 24.3 - 0.05, s * 24.3 + 0.05, 'bleup')
m.uni([(6.9, 3.12, 24.3), (-6.9, 3.12, 24.3), (-6.9, 3.12, -24.3), (6.9, 3.12, -24.3)], 'panneau')
cheminee(m, 1, -14, 6.5, 9.6)
liste.append(m)


# ---------- Antoing (41 x 11,8) : 1982, brique foncée et grands pans d'ardoise ----------
def antoing(m, F, a, w, H, k):
    m.d(F, a, a + w, 0, 0.35, 0, 0.06, 'betonc')
    c = a + w / 2
    if k == 'v':
        m.d(F, c - 1.5, c + 1.5, 0.9, 2.6, 0, 0.03, 'vitre')
        for e in (-1.55, -0.55, 0.48, 1.47):
            m.d(F, c + e, c + e + 0.08, 0.9, 2.6, 0.03, 0.09, 'rouge')
    elif k == 'p':
        m.d(F, c - 1.4, c + 1.4, 0.05, 2.6, 0, 0.03, 'vitre')
        for e in (-1.45, -0.04, 1.37):
            m.d(F, c + e, c + e + 0.09, 0.05, 2.6, 0.03, 0.1, 'rouge')
        m.d(F, c - 1.7, c + 1.7, 2.6, 2.9, 0, 0.3, 'rouge')


m = Modele('antoing', 1.0)
q = 5.2
for z0, z1, H, h, c in ((-20.5, 4, 3.1, 4.6, 'A'), (4, 20.5, 3.1, 6.2, 'B')):
    L = z1 - z0
    n = round(L / 4.1)
    mur(m, DROITE(q, z1), L, H, n, 'vpv' if c == 'A' else 'mvvm', 'briqueF', 'A', antoing); mur(m, GAUCHE(q, z0), L, H, n, 'mvp' if c == 'A' else 'vmvm', 'briqueF', 'A', antoing)
    toiture(m, q, z0, z1, H, h, 'ardoise', c + 'T', 2 if c == 'A' else 1, deb=0.7)
    # la face extérieure d'abord : c'est elle qui est cuite (l'autre touche le corps voisin)
    for F in (AVANT(q, z0), ARRIERE(q, z1))[::1 if c == 'A' else -1]:
        m.f([F.p(0, 0), F.p(2 * q, 0), F.p(2 * q, H), F.p(q, H + h), F.p(0, H)], 'briqueF', c + 'S')
marquise(m, q, q + 3.2, 3.0, 2.8, -12, 2, 'rouge', 4, toit='rouge')
liste.append(m)

# ---------- Mons : passerelle-hall blanche au-dessus des voies (191 x 43) ; ici x = en travers des voies ----------
m = Modele('mons', 0.5)
LX, N = 95, 32


def prof(x):  # hauteur du faîte et demi-largeur le long du hall
    k = math.cos(x / LX * math.pi / 2)
    return 13.5 + 9.5 * k ** 0.8, 13 + 8 * k ** 0.7


m.uboite(-LX, LX, 7.2, 8.2, -9.5, 9.5, 'acierb')
for s in (1, -1):  # garde-corps vitrés, rives
    m.uboite(-LX, LX, 8.2, 9.4, min(s * 9.3, s * 9.4), max(s * 9.3, s * 9.4), 'vitreC')
    m.uboite(-LX, LX, 6.7, 8.4, min(s * 9.4, s * 10.1), max(s * 9.4, s * 10.1), 'acierb')
xs = [-LX + 2 * LX * i / N for i in range(N + 1)]
for i in range(N + 1):  # nervures en V renversé
    h, w = prof(xs[i])
    for s in (1, -1):
        a, b, c = (xs[i], 7.4, s * 9.7), (xs[i], 11.2, s * w), (xs[i], h, s * 1.4)
        m.barre(a, b, 0.75, 'acierb', 0.5); m.barre(b, c, 0.5, 'acierb', 0.38)
for i in range(N):
    h0, w0 = prof(xs[i]); h1, w1 = prof(xs[i + 1])
    for s in (1, -1):
        g = [(xs[i], 11.3, s * w0), (xs[i + 1], 11.3, s * w1), (xs[i + 1], h1 + 0.1, s * 1.4), (xs[i], h0 + 0.1, s * 1.4)]
        g = g if s > 0 else g[::-1]
        m.uni(g, 'vitreC' if i % 4 else 'acierb'); m.uni(g[::-1], 'vitreC' if i % 4 else 'acierb')
        m.barre((xs[i], 11.2, s * w0), (xs[i + 1], 11.2, s * w1), 0.5, 'acierb')
        m.barre((xs[i], h0, s * 1.4), (xs[i + 1], h1, s * 1.4), 0.4, 'acierb')
# les deux grands arcs blancs et leurs suspentes
for s in (1, -1):
    A = lambda t: (-52 + 104 * t, 7.4 + 15.5 * (4 * t * (1 - t)) ** 0.85, s * (20.5 - 3 * 4 * t * (1 - t)))
    for i in range(20):
        m.barre(A(i / 20), A((i + 1) / 20), 1.5 if 4 < i < 15 else 2.0, 'acierb', 1.5 if 3 < i < 14 else 2.0)
    for i in range(3, 18):
        p = A(i / 20)
        m.barre((p[0], 7.9, s * 10), p, 0.16, 'acierb')
    for x in (-52, 52):
        m.barre((x, 7.6, s * 9.8), (x, 7.4, s * 20.5), 1.4, 'acierb')
# tours d'accès aux deux bouts
for s in (1, -1):
    m.uboite(min(s * 88, s * 95), max(s * 88, s * 95), -2, 7.4, -9, 9, 'acierb')
    m.uboite(min(s * 95, s * 95.1), max(s * 95, s * 95.1), 0, 6.4, -7, 7, 'vitre')
liste.append(m)

atlas('gares', liste, 2048, dist=0.9, ext=0.5)
