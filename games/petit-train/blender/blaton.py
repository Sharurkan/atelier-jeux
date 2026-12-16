# Gare de Blaton, d'après photos (Wikimedia Commons, vues mais non reprises) et emprises OpenStreetMap :
# bâtiment voyageurs de 1960 (39,2 x 8,2), cabine de signalisation en brique à étage (32,2 x 11,6), local technique (50 x 13,7).
# Repère : z = le long des voies, +x = côté quai. Vu du quai, la gauche est vers +z.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *

vide()
G = dict(dist=1.6)
Mat('brique', '#6f453d', 0.9, 'brique', '#5b3832', '#8b7a70', sale=0.3, sol=1.2)
Mat('brique2', '#6b403a', 0.9, 'brique', '#59342f', '#a08d80', sale=0.3, sol=1.2)
Mat('bleuc', '#7aa5b4', 0.8, sale=0.3, dist=0.6, sol=1.0)
Mat('bleup', '#3f79a6', 0.55, sale=0.18, dist=0.4)
Mat('bleuf', '#1c2c4d', 0.45, sale=0.12, dist=0.4)
Mat('tuile', '#7a5a4d', 0.88, 'tuile', '#5f463d', '#42281f', sale=0.5, **G)
Mat('tuileF', '#4d4340', 0.85, 'tuile', '#3b3331', '#241f1d', sale=0.45, **G)
Mat('vitre', '#1a242b', 0.08, sale=0, ao=0.6, dist=0.4)
Mat('vitreC', '#8fa3a6', 0.15, sale=0.1, ao=0.5, dist=0.8)
Mat('pave', '#a9b6b2', 0.2, 'pierre', '#93a39f', '#5c6664', sale=0.2, dist=0.4)
Mat('blanc', '#dcdad2', 0.6, sale=0.25, dist=0.5)
Mat('betonc', '#b9b6ac', 0.85, sale=0.5, dist=0.8, sol=1)
Mat('zinc', '#6f767b', 0.45, sale=0.3, dist=0.5)
Mat('fer', '#2c3034', 0.5, sale=0.1, dist=0.4)
Mat('papier', '#d8cf9a', 0.8, sale=0.1, dist=0.4)
Mat('tole', '#d4d5d1', 0.55, 'bardage', '#c9cac6', '#a9aaa6', sale=0.3, sol=0.8)
Mat('porteG', '#5d666b', 0.5, sale=0.2, dist=0.4)

DROITE = lambda q, z1: Repere((q, 0, z1), (0, 0, -1))
GAUCHE = lambda q, z0: Repere((-q, 0, z0), (0, 0, 1))
ARRIERE = lambda q, z1: Repere((-q, 0, z1), (1, 0, 0))
AVANT = lambda q, z0: Repere((q, 0, z0), (-1, 0, 0))


def pan(m, F, a0, a1, y0, y1, mat, cle, ech=1.0):
    m.f([F.p(a0, y0), F.p(a1, y0), F.p(a1, y1), F.p(a0, y1)], mat, cle, ech=ech)


def fen(m, F, a0, a1, y0, y1, n, cadre, appui='blanc', haut=None, vit='vitre'):
    """fenêtre : vitre, montants, traverse haute, appui en relief (vraie géométrie)"""
    m.d(F, a0, a1, y0, y1, 0, 0.012, vit)
    for i in range(n + 1):
        x = a0 + (a1 - a0) * i / n
        m.d(F, x - 0.035, x + 0.035, y0, y1, 0.012, 0.06, cadre)
    for y in [y0, y1] + ([haut] if haut else []):
        m.d(F, a0, a1, y - 0.035, y + 0.035, 0.012, 0.06, cadre)
    if appui:
        P = [F.p(a0 - 0.12, y0 - 0.13, e) for e in (0, 0.13)] + [F.p(a1 + 0.12, y0 - 0.02, e) for e in (0, 0.13)]
        X, Y, Z = ([p[i] for p in P] for i in range(3))
        m.uboite(min(X), max(X), min(Y), max(Y), min(Z), max(Z), appui)


def porte(m, F, a0, a1, y1, n, cadre, plein=0.75, imposte=None, vit='vitre'):
    m.d(F, a0, a1, 0.04, y1, 0, 0.02, vit)
    w = (a1 - a0) / n
    for i in range(n):
        for x in (a0 + i * w, a0 + (i + 1) * w - 0.1):
            m.d(F, x, x + 0.1, 0.04, y1, 0.02, 0.08, cadre)
    m.d(F, a0, a1, 0.04, plein, 0.02, 0.06, cadre)
    for y in [y1 - 0.08] + ([imposte] if imposte else []):
        m.d(F, a0, a1, y, y + 0.09, 0.02, 0.08, cadre)


def lo_boite(m, F, a0, a1, y0, y1, e0, e1, mat):
    P = [F.p(a, y, e) for a in (a0, a1) for y in (y0, y1) for e in (e0, e1)]
    X, Y, Z = ([p[i] for p in P] for i in range(3))
    m.uboite(min(X), max(X), min(Y), max(Y), min(Z), max(Z), mat)


def croupes(m, x, z0, z1, y, h, deb, mat, cle, n=3, rive='bleup', dessous='blanc', plis=0.0):
    """toit à quatre pans, bord de rive épais, sous-face claire, arêtiers et faîtage en demi-tuiles"""
    X, a, b = x + deb, z0 - deb, z1 + deb
    ra, rb = a + X, b - X  # même pente sur les quatre pans
    T = y + h
    zs = [ra + (rb - ra) * i / n for i in range(n + 1)]
    for i in range(n):
        for s, o in ((1, 1), (-1, -1)):
            q = [(s * X, y, zs[i + 1]), (s * X, y, zs[i]), (0, T, zs[i]), (0, T, zs[i + 1])]
            m.f(q if s > 0 else [q[1], q[0], q[3], q[2]], mat, cle + 'P', hi=(i == 0 and s > 0), ech=0.8)
    m.f([(X, y, a), (-X, y, a), (0, T, ra)], mat, cle + 'C', ech=0.8)
    m.f([(-X, y, b), (X, y, b), (0, T, rb)], mat, cle + 'C', hi=False, ech=0.8)
    m.f([(X, y, ra), (X, y, a), (0, T, ra)], mat, cle + 'c', ech=0.8)
    m.f([(-X, y, rb), (-X, y, b), (0, T, rb)], mat, cle + 'c', hi=False, ech=0.8)
    m.f([(-X, y, a), (-X, y, ra), (0, T, ra)], mat, cle + 'd', ech=0.8)
    m.f([(X, y, b), (X, y, rb), (0, T, rb)], mat, cle + 'd', hi=False, ech=0.8)
    for p in ((X, y, a), (-X, y, a)):
        m.barre(p, (0, T + 0.03, ra), 0.16, mat + 'R')
    for p in ((X, y, b), (-X, y, b)):
        m.barre(p, (0, T + 0.03, rb), 0.16, mat + 'R')
    m.barre((0, T + 0.03, ra), (0, T + 0.03, rb), 0.18, mat + 'R')
    # rives, gouttière arrondie, sous-face
    for s in (1, -1):
        m.uboite(min(s * X, s * (X - 0.06)), max(s * X, s * (X - 0.06)), y - 0.24, y + 0.03, a, b, rive)
        m.barre((s * (X + 0.07), y - 0.05, a), (s * (X + 0.07), y - 0.05, b), 0.13, rive)
        zz = a if s < 0 else b
        m.uboite(-X, X, y - 0.24, y + 0.03, min(zz, zz - s * 0.06), max(zz, zz - s * 0.06), rive)
    m.uni([(-X, y - 0.2, a), (X, y - 0.2, a), (X, y - 0.2, b), (-X, y - 0.2, b)], dessous)


Mat('tuileR', '#6c4f44', 0.88, sale=0.3)
Mat('tuileFR', '#443b39', 0.88, sale=0.3)
liste = []

# ---------- Bâtiment voyageurs ----------
m = Modele('blaton', 1.0)
q, L, H, S = 4.1, 39.2, 3.5, 1.2


def soubassement(F, a0, a1, trous):
    x = a0
    for t0, t1 in sorted(trous) + [(a1, a1)]:
        if t0 > x:
            m.d(F, x, t0, 0, S, 0, 0.05, 'brique')
        x = max(x, t1)


def portail(F, a0, a1, p0, p1):
    m.d(F, a0, a1, 0, H, 0, 0.05, 'brique')
    for x0, x1 in ((a0, p0 - 0.05), (p1 + 0.05, a1)):
        lo_boite(m, F, x0 + 0.02, x1 - 0.02, 0, 2.62, 0, 0.16, 'brique')
    porte(m, F, p0, p1, 2.6, 2, 'bleup', 0.8, 2.1, 'vitreC')


F = DROITE(q, L / 2)  # côté quai, de gauche à droite
pan(m, F, 0, L, 0, H, 'bleuc', 'Q')
soubassement(F, 0, L, [(3.0, 3.9), (7.2, 11.0), (15.6, 18.2), (25.8, 30.2), (31.6, 33.0)])
fen(m, F, 1.1, 2.3, 1.35, 2.45, 1, 'bleup')
m.d(F, 3.0, 3.9, 0.04, 2.35, 0, 0.05, 'fer')
fen(m, F, 5.0, 6.6, 1.35, 2.5, 2, 'bleup')
portail(F, 7.2, 11.0, 8.1, 10.1)
m.d(F, 8.25, 9.0, 1.05, 1.85, 0.08, 0.09, 'papier'); m.d(F, 9.2, 9.95, 1.05, 1.85, 0.08, 0.09, 'papier')
fen(m, F, 11.7, 14.3, 1.35, 2.55, 3, 'bleup')
m.d(F, 14.6, 15.3, 1.25, 2.2, 0, 0.05, 'bleuf')
porte(m, F, 15.6, 18.2, 2.55, 2, 'bleup', 0.8, 2.05, 'vitreC')
m.d(F, 18.5, 19.3, 1.2, 2.1, 0, 0.05, 'bleuf')
fen(m, F, 20.4, 23.6, 1.35, 2.6, 3, 'bleup')
porte(m, F, 25.8, 30.2, 2.75, 4, 'bleup', 1.95, 2.25)
m.d(F, 25.9, 30.1, 0.06, 1.95, 0.06, 0.085, 'bleup')
porte(m, F, 31.6, 33.0, 2.75, 1, 'bleup', 2.0, 2.2)
fen(m, F, 34.6, 37.2, 1.35, 2.55, 2, 'bleup')
for a in (6.9, 15.05, 24.6, 33.8, 38.9):
    m.barre(F.p(a, 0, 0.07), F.p(a, H - 0.45, 0.07), 0.1, 'fer'); m.barre(F.p(a, H - 0.45, 0.07), F.p(a, H - 0.12, 0.9), 0.1, 'fer')

F = GAUCHE(q, -L / 2)  # côté place
pan(m, F, 0, L, 0, H, 'bleuc', 'R')
soubassement(F, 0, L, [(5.9, 8.4), (30.3, 33.9)])
fen(m, F, 1.4, 4.4, 1.3, 2.6, 3, 'bleup')
porte(m, F, 5.9, 8.4, 2.6, 2, 'bleup', 0.8, 2.1)
for a in (11.0, 15.6, 20.2, 24.8):
    fen(m, F, a, a + 2.3, 1.3, 2.6, 3 if a > 12 else 2, 'bleup', haut=2.2)
portail(F, 30.3, 33.9, 31.1, 33.1)
fen(m, F, 34.9, 38.3, 1.3, 2.6, 3, 'bleup', haut=1.65)
for a in (9.8, 19.2, 28.6, 38.9):
    m.barre(F.p(a, 0, 0.07), F.p(a, H - 0.45, 0.07), 0.1, 'fer'); m.barre(F.p(a, H - 0.45, 0.07), F.p(a, H - 0.12, 0.9), 0.1, 'fer')
lo_boite(m, F, 34.3, 34.65, 1.15, 1.6, 0, 0.22, 'rougeP') if 'rougeP' in MATS else None

F = ARRIERE(q, L / 2)  # bout côté cabine de signalisation
pan(m, F, 0, 2 * q, 0, H, 'bleuc', 'B1')
soubassement(F, 0, 2 * q, [(5.5, 6.7)])
for a in (1.2, 3.0):
    fen(m, F, a, a + 0.8, 1.3, 2.6, 1, 'bleup')
porte(m, F, 5.5, 6.7, 2.4, 1, 'bleup', 2.3)
F = AVANT(q, -L / 2)  # bout côté parking
pan(m, F, 0, 2 * q, 0, H, 'bleuc', 'B2')
soubassement(F, 0, 2 * q, [])
for a in (2.0, 3.6, 5.2):
    fen(m, F, a, a + 1.0, 1.3, 2.6, 1, 'bleup')
croupes(m, q, -L / 2, L / 2, H + 0.08, 3.55, 1.25, 'tuile', 'T', 3)
m.boite(-0.45, 0.45, H + 2.4, H + 4.2, -13.4, -12.2, 'brique', cle='chem', haut='zinc')
m.uboite(-0.12, 0.12, H + 4.2, H + 5.5, -12.95, -12.7, 'zinc')
liste.append(m)

# ---------- Cabine de signalisation : brique, étage vitré, partie basse à gauche (vue du quai) ----------
m = Modele('blaton_bloc', 0.8)
q, L = 5.8, 32.2
zb = L / 2 - 7.6  # le corps bas occupe z > zb
qb = 4.6
F = DROITE(q, zb)
W = zb + L / 2
H = 7.3
pan(m, F, 0, W, 0, H, 'brique2', 'Q')
fen(m, F, 1.5, 4.4, 4.5, 6.6, 2, 'blanc', haut=5.0)
m.d(F, 4.6, 7.2, 0.9, 6.7, 0, 0.04, 'pave')
for i in range(14):
    m.d(F, 4.6, 7.2, 0.9 + i * 0.415 - 0.015, 0.9 + i * 0.415 + 0.015, 0.04, 0.05, 'betonc')
fen(m, F, 7.6, 23.2, 4.5, 6.6, 12, 'blanc', haut=5.0)
m.d(F, 1.35, 23.35, 6.6, 6.8, 0, 0.12, 'blanc')
fen(m, F, 1.6, 4.0, 1.4, 2.8, 2, 'blanc')
m.d(F, 3.2, 4.2, 0.1, 2.5, 0, 0.06, 'porteG')
fen(m, F, 7.7, 15.2, 1.4, 2.8, 6, 'blanc')
for a in (16.6, 20.1):
    m.d(F, a - 0.15, a + 3.15, 0.05, 2.95, 0, 0.05, 'blanc'); m.d(F, a, a + 3, 0.05, 2.8, 0.05, 0.07, 'fer')
F = GAUCHE(q, -L / 2)
pan(m, F, 0, W, 0, H, 'brique2', 'R')
fen(m, F, 2.0, 17.0, 4.7, 6.5, 10, 'blanc')
for a in (2.0, 6.0, 10.0, 14.0):
    fen(m, F, a, a + 2.4, 1.4, 2.8, 2, 'blanc')
m.d(F, 19.0, 21.2, 0.05, 2.6, 0, 0.06, 'bleup')
F = AVANT(q, -L / 2)
pan(m, F, 0, 2 * q, 0, H, 'brique2', 'B')
fen(m, F, 1.2, 10.4, 4.7, 6.5, 7, 'blanc')
for a in (1.4, 5.0):
    m.d(F, a, a + 2.6, 0.05, 2.7, 0, 0.06, 'fer')
m.d(F, 8.8, 10.2, 0.05, 2.5, 0, 0.06, 'bleup')
F = ARRIERE(q, zb)
pan(m, F, 0, 2 * q, 0, H, 'brique2', 'B3')
croupes(m, q, -L / 2, zb, H + 0.1, 4.6, 0.55, 'tuileF', 'T', 2, rive='blanc')
# lucarnes
for s in (1, -1):
    for z in (-9.6, 1.6):
        x = s * 4.1
        m.uboite(min(s * 1.2, x), max(s * 1.2, x), H + 1.3, H + 2.75, z - 0.95, z + 0.95, 'tuileFR')
        m.uboite(min(x, x + s * 0.06), max(x, x + s * 0.06), H + 1.75, H + 2.6, z - 0.8, z + 0.8, 'blanc')
        m.uboite(min(x, x + s * 0.09), max(x, x + s * 0.09), H + 1.85, H + 2.5, z - 0.7, z + 0.7, 'vitreC')
        for t in (1, -1):
            p = [(x + s * 0.35, H + 2.7, z), (x + s * 0.35, H + 2.7, z + t * 1.15), (s * 1.0, H + 3.4, z), ]
            m.uni(p, 'tuileFR'); m.uni(p[::-1], 'tuileFR')
        pf = [(x + s * 0.35, H + 2.72, z - 1.15), (x + s * 0.35, H + 2.72, z + 1.15), (s * 0.9, H + 3.55, z)]
        m.uni(pf, 'tuileFR'); m.uni(pf[::-1], 'tuileFR')
# corps bas
H2 = 5.5
for F, k in ((DROITE(qb, L / 2), 'bq'), (GAUCHE(qb, zb), 'br')):
    pan(m, F, 0, 7.6, 0, H2, 'brique2', k)
    fen(m, F, 4.4, 6.6, 3.6, 5.0, 2, 'blanc'); fen(m, F, 4.4, 6.6, 1.2, 2.3, 2, 'blanc')
F = ARRIERE(qb, L / 2)
pan(m, F, 0, 2 * qb, 0, H2, 'brique2', 'bb')
fen(m, F, 2.0, 4.2, 3.6, 5.0, 2, 'blanc'); fen(m, F, 5.4, 7.6, 3.6, 5.0, 2, 'blanc'); m.d(F, 4.0, 5.2, 0.05, 2.3, 0, 0.06, 'bleup')
X, y, T = qb + 0.5, H2 + 0.1, H2 + 3.6
b = L / 2 + 0.5
rb = b - X
za = zb - 2.4  # entre dans le grand toit
for s in (1, -1):
    g = [(s * X, y, rb), (s * X, y, za), (0, T, za), (0, T, rb)]
    m.f(g if s > 0 else [g[1], g[0], g[3], g[2]], 'tuileF', 'bP', hi=s > 0, ech=0.8)
    t = [(X, y, b), (X, y, rb), (0, T, rb)] if s > 0 else [(-X, y, rb), (-X, y, b), (0, T, rb)]
    m.f(t, 'tuileF', f'bt{s}', ech=0.8)
    m.barre((s * X, y, b), (0, T + 0.03, rb), 0.16, 'tuileFR')
    m.uboite(min(s * X, s * (X - 0.06)), max(s * X, s * (X - 0.06)), y - 0.26, y + 0.04, zb, b, 'blanc')
m.f([(-X, y, b), (X, y, b), (0, T, rb)], 'tuileF', 'bC', ech=0.8)
m.uboite(-X, X, y - 0.26, y + 0.04, b - 0.06, b, 'blanc')
m.uni([(-X, y - 0.2, zb), (X, y - 0.2, zb), (X, y - 0.2, b), (-X, y - 0.2, b)], 'blanc')
m.barre((0, T + 0.03, za), (0, T + 0.03, rb), 0.18, 'tuileFR')
m.boite(1.6, 2.5, H2 + 1.4, H + 3.0, zb + 1.0, zb + 2.2, 'brique2', cle='chem', haut='zinc')
liste.append(m)

# ---------- Local technique : long volume bas à toit plat, bardage clair ----------
m = Modele('blaton_tech', 0.6)
q, L, H = 6.85, 50, 4.6
for k, F, n in (('Q', DROITE(q, L / 2), L), ('R', GAUCHE(q, -L / 2), L), ('A', AVANT(q, -L / 2), 2 * q), ('B', ARRIERE(q, L / 2), 2 * q)):
    pan(m, F, 0, n, 0, H, 'tole', k)
    m.d(F, 0, n, 0, 0.5, 0, 0.05, 'betonc')
    for a in ((4, 14, 25, 38) if n > 20 else (4,)):
        m.d(F, a, a + (2.4 if a != 25 else 3.6), 0.05, 2.7, 0, 0.07, 'porteG')
        for j in range(5):
            m.d(F, a + 4.2, a + 6.2, 2.6 + j * 0.22, 2.72 + j * 0.22, 0, 0.09, 'porteG')
m.uboite(-q - 0.08, q + 0.08, H - 0.1, H + 0.35, -L / 2 - 0.08, L / 2 + 0.08, 'blanc')
for z in (-15, -2, 11, 19):
    m.uboite(-1.4, 1.2, H + 0.35, H + 1.35, z - 1.1, z + 1.1, 'zinc')
liste.append(m)

atlas('blaton', liste, 2048, dist=0.9, ext=0.5)
