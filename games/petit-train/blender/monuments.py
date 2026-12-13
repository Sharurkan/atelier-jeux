# Repères de la ligne : cathédrale de Tournai, beffroi de Mons, passerelle de la gare de Mons, gare de Tournai,
# chevalement de mine, cimenterie d'Antoing, cheminée d'usine. Un seul atlas.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *

vide()
G = dict(dist=3.0)
Mat('tournai', '#8d8a80', 0.9, 'pierre', '#7b786f', '#6a675f', sale=0.5, **G)
Mat('tournai2', '#a09b8d', 0.9, 'pierre', '#8f8a7d', '#77736a', sale=0.45, **G)
Mat('moulure', '#a5a195', 0.85, sale=0.4, dist=1.0)
Mat('ardoise', '#4d5661', 0.55, 'ardoise', '#3e464f', '#2b3036', sale=0.35, **G)
Mat('vitrail', '#20262c', 0.15, sale=0.1, ao=0.8, dist=1.0)
Mat('beffroi', '#a3967f', 0.9, 'pierre', '#8f846f', '#7a705e', sale=0.5, **G)
Mat('cuivre', '#5f7f6c', 0.6, sale=0.5, **G)
Mat('horloge', '#e9e4d2', 0.4, sale=0.05, dist=0.5)
Mat('noir', '#1c1d1f', 0.5, sale=0, ao=0)
Mat('or', '#c79a3a', 0.35, sale=0, ao=0)
Mat('acierb', '#eceeec', 0.4, sale=0.12, dist=1.0)
Mat('verre', '#8fb0bf', 0.08, sale=0.05, ao=0.5, dist=1.0)
Mat('betonc', '#c9c6bd', 0.85, sale=0.4, sol=3, **G)
Mat('beton', '#b4b0a6', 0.9, sale=0.6, sol=3, **G)
Mat('rouille', '#6b3a2c', 0.75, sale=0.6, dist=1.0)
Mat('brique', '#93503c', 0.9, 'brique', '#7a4030', '#a39a8e', sale=0.4, sol=1.5)
Mat('briqueT', '#a5604a', 0.9, 'brique', '#8f5040', '#c0b4a2', sale=0.3, sol=1.2)
Mat('blanc', '#e6e1d4', 0.6, sale=0.2, dist=0.5)
Mat('socle', '#8e959b', 0.75, sale=0.3, dist=0.5)
Mat('vitre', '#1b242c', 0.08, sale=0, ao=0.6, dist=0.4)
Mat('porte', '#2d4a3c', 0.5, sale=0.1, dist=0.4)
Mat('zinc', '#8b9196', 0.45, sale=0.3, dist=0.5)
Mat('tole', '#9aa3a3', 0.55, 'bardage', '#8d9696', '#6d7575', sale=0.45, sol=2, **G)
Mat('rougeb', '#b03a30', 0.7, sale=0.3, dist=1)
Mat('blancb', '#e0ddd6', 0.7, sale=0.4, dist=1)
liste = []


# ---------- Cathédrale Notre-Dame de Tournai (x = long, chœur vers +x) ----------
m = Modele('cathedrale', 0.42)


def arcades(F, L, y, n, w, hd, mat='vitrail', bord=0.5, brise=False, a0=0):
    for i in range(n):
        m.arc(F, a0 + (i + 0.5) * L / n, y, w, hd, 0.1, mat, bord, 'moulure', brise)


def cordon(F, L, y, h=0.6, e=0.5):
    m.d(F, 0, L, y, y + h, 0, e, 'moulure')


# nef romane : bas-côtés + vaisseau central
m.boite(-80, -8, 0, 11, -14, 14, 'tournai', cle='bas', sans=('bas', 'haut', 'droite'))
for s in (1, -1):
    q = [(-80, 11, 14.4 * s), (-8, 11, 14.4 * s), (-8, 15, 7 * s), (-80, 15, 7 * s)]
    m.f(q if s > 0 else q[::-1], 'ardoise', 'basT' + ('' if s > 0 else 'b'))
m.boite(-80, -8, 11, 25, -7, 7, 'tournai', cle='nef', sans=('bas', 'haut', 'droite'))
m.toit(-80, -8, -7, 7, 25, 9, 'ardoise', 'tournai', axe='x', cle='nefT', avant=True)
F = Repere((-8, 0, -14), (-1, 0, 0))
arcades(F, 72, 3.2, 12, 2.6, 4)
cordon(F, 72, 10.2); cordon(F, 72, 0, 1.5, 0.6)
for i in range(13):
    m.d(F, i * 6 - 0.6, i * 6 + 0.6, 0, 10.2, 0, 0.8, 'moulure')
F = Repere((-8, 0, -7), (-1, 0, 0))
arcades(F, 72, 16.3, 24, 1.5, 2, bord=0.35); arcades(F, 72, 20.2, 12, 2.0, 2)
cordon(F, 72, 24.3); cordon(F, 72, 19.4, 0.4)
F = Repere((-80, 0, -14), (0, 0, 1))  # façade ouest
m.arc(F, 14, 0.5, 5, 5, 0.1, 'porte', 1.0, 'moulure', True)
m.arc(F, 5, 0.5, 2.4, 3.5, 0.1, 'porte', 0.6, 'moulure', True); m.arc(F, 23, 0.5, 2.4, 3.5, 0.1, 'porte', 0.6, 'moulure', True)
F = Repere((-80, 0, -7), (0, 0, 1))
m.arc(F, 7, 17, 5.6, 0, 0.1, 'vitrail', 0.8, 'moulure', n=10)
m.arc(F, 7, 12.6, 5.6, 1.2, 0.1, 'vitrail', 0.5, 'moulure')
# transept, absides arrondies
m.boite(-11, 11, 0, 27, -26, 26, 'tournai', cle='tra', sans=('bas', 'haut', 'avant', 'arriere'))
m.toit(-11, 11, -26, 26, 27, 10, 'ardoise', 'tournai', cle='traT')
arcades(Repere((-11, 0, -26), (0, 0, 1)), 52, 17, 14, 1.8, 3)


def abside(F, L):
    for y, h in ((2, 4), (9, 3), (14, 2), (18, 3)):
        m.arc(F, L / 2, y, L * 0.42, h, 0.1, 'vitrail', 0.4, 'moulure')
    for y in (7.6, 13, 17, 23.3):
        cordon(F, L, y, 0.5)


for s in (1, -1):
    d = 7 if s > 0 else 0
    m.tour(0, 26 * s, 9.5, 0, 24, 'tournai', n=14, rot=0, arcdeb=d, arcfin=d + 7, cle='abs', detail=abside)
    m.tour(0, 26 * s, 10, 24, 33, 'ardoise', 0, n=14, rot=0, arcdeb=d, arcfin=d + 7, cle='absT')


def clocher(cx, cz, w, hb, hf, cle, niveaux):
    q = w / 2
    m.boite(cx - q, cx + q, 0, hb, cz - q, cz + q, 'tournai2', cle=cle, sans=('bas', 'haut'))
    m.tour(cx, cz, (q + 0.5) * math.sqrt(2), hb, hb + hf, 'ardoise', 0, 4, cle=cle + 'F')
    for F in (Repere((cx + q, 0, cz + q), (0, 0, -1)), Repere((cx + q, 0, cz - q), (-1, 0, 0))):
        for y, n, lw, lh in niveaux:
            arcades(F, w - 2, y, n, lw, lh, bord=0.35, a0=1)
            cordon(F, w, y - 1.2, 0.6, 0.45)
        cordon(F, w, hb - 1, 1, 0.7)
        for a in (0, w - 1.1):
            m.d(F, a, a + 1.1, 0, hb, 0, 0.6, 'moulure')
    for a, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)):  # clochetons
        m.tour(cx + a * (q - 0.6), cz + b * (q - 0.6), 1.2, hb, hb + 5.5, 'ardoise', 0, 4, cle='cloch')


NIV = ((30, 2, 2.4, 3.2), (38, 3, 1.7, 3), (46, 2, 2.6, 4.5), (54, 3, 1.5, 1.6))
for x in (14, -14):
    for z in (-20, 20):
        clocher(x, z, 10, 58, 24, 'clo', NIV)
clocher(0, 0, 15, 50, 26, 'lant', ((38, 4, 2, 4),))
# chœur gothique : déambulatoire, vaisseau haut, chevet, arcs-boutants
m.boite(11, 58, 0, 14, -17, 17, 'tournai2', cle='chb', sans=('bas', 'haut'))
for s in (1, -1):
    q = [(11, 14, 17.4 * s), (58, 14, 17.4 * s), (58, 17.5, 8 * s), (11, 17.5, 8 * s)]
    m.f(q if s > 0 else q[::-1], 'ardoise', 'chbT' + ('' if s > 0 else 'b'))
m.boite(11, 58, 14, 34, -8, 8, 'tournai2', cle='cho', sans=('bas', 'haut', 'droite'))
m.toit(5, 58, -8, 8, 34, 11, 'ardoise', None, axe='x', cle='choT', deb=0.6)
F = Repere((58, 0, -17), (-1, 0, 0))
arcades(F, 47, 3, 7, 4.4, 4, brise=True); cordon(F, 47, 13.3)
F = Repere((58, 0, -8), (-1, 0, 0))
arcades(F, 47, 18.2, 7, 4.6, 9, brise=True, bord=0.45); cordon(F, 47, 33.2, 0.8, 0.7)
for i in range(7):
    for k in (-0.8, 0.8):
        a = (i + 0.5) * 47 / 7 + k
        m.d(F, a - 0.1, a + 0.1, 18.2, 29.5, 0.1, 0.4, 'moulure')


def chevet(F, L):
    m.arc(F, L / 2, 18.2, L * 0.6, 9, 0.1, 'vitrail', 0.4, 'moulure', True)
    cordon(F, L, 33.2, 0.8, 0.7)


def chapelles(F, L):
    m.arc(F, L / 2, 3, L * 0.5, 4, 0.1, 'vitrail', 0.5, 'moulure', True)
    cordon(F, L, 13.3)


m.tour(58, 0, 8, 14, 34, 'tournai2', n=10, rot=0, arcdeb=7, arcfin=13, cle='chev', detail=chevet)
m.tour(58, 0, 8.6, 34, 45, 'ardoise', 0, n=10, rot=0, arcdeb=7, arcfin=13, cle='chevT')
m.tour(58, 0, 17, 0, 14, 'tournai2', n=10, rot=0, arcdeb=7, arcfin=13, cle='chevb', detail=chapelles)
m.tour(58, 0, 17.4, 14, 17.5, 'ardoise', 8, n=10, rot=0, arcdeb=7, arcfin=13, cle='chevbT')
for i in range(8):
    x = 11.8 + i * 45.8 / 7
    for s in (1, -1):
        m.uboite(x - 0.8, x + 0.8, 0, 22, 17.5 * s - 1.2, 17.5 * s + 1.2, 'moulure')
        m.tour(x, 17.5 * s, 1.3, 22, 27, 'ardoise', 0, 4, cle='cloch')
        m.barre((x, 21, 17 * s), (x, 28, 8 * s), 0.9, 'moulure'); m.barre((x, 17, 17 * s), (x, 22, 8 * s), 0.8, 'moulure')
liste.append(m)

# ---------- Beffroi de Mons (87 m, baroque) ----------
m = Modele('beffroi', 0.9)
W = 14
m.boite(-7, 7, 0, 44, -7, 7, 'beffroi', cle='fut', sans=('bas',), haut='cuivre')
for F in (Repere((7, 0, 7), (0, 0, -1)), Repere((7, 0, -7), (-1, 0, 0))):
    m.d(F, 0, W, 0, 3, 0, 0.6, 'moulure')
    for y in (14, 27, 42.6):
        m.d(F, -0.5, W + 0.5, y, y + 0.7, 0, 0.9, 'moulure'); m.d(F, 0, W, y - 0.8, y, 0, 0.45, 'moulure')
    for a in (0, 3.1, 9.5, 12.6):
        m.d(F, a, a + 1.4, 3, 42, 0, 0.5, 'beffroi')
        for y in (12.4, 25.4, 40.8):
            m.d(F, a - 0.2, a + 1.6, y, y + 0.8, 0, 0.75, 'moulure')
    for y, h in ((4.5, 4.2), (17, 4.6), (30, 6)):
        m.arc(F, 7, y, 3.4, h, 0.1, 'vitrail', 0.45, 'moulure')
    for a in (2.25, 11.7):
        for y in (6, 18.5, 32):
            m.arc(F, a, y, 0.9, 2, 0.1, 'vitrail', 0.2, 'moulure')
# étage des cloches + horloges
m.boite(-5.4, 5.4, 44, 60, -5.4, 5.4, 'beffroi', cle='cloches', sans=('bas',), haut='cuivre')
for F in (Repere((5.4, 0, 5.4), (0, 0, -1)), Repere((5.4, 0, -5.4), (-1, 0, 0))):
    m.arc(F, 5.4, 45, 3.4, 5, 0.1, 'vitrail', 0.5, 'moulure')
    for y in range(7):
        m.d(F, 3.7, 7.1, 45.3 + y * 0.8, 45.6 + y * 0.8, 0.1, 0.4, 'zinc')
    for a in (0, 2, 7.7, 9.7):
        m.d(F, a, a + 1.1, 44, 58.4, 0, 0.45, 'moulure')
    m.d(F, -0.4, 11.2, 58.9, 59.8, 0, 0.8, 'moulure')
    c, yc, r, n = 5.4, 56.4, 1.9, 20
    for rr, e, mt in ((r + 0.25, 0.5, 'or'), (r, 0.55, 'horloge')):
        m.h([F.p(c + rr * math.cos(2 * math.pi * i / n), yc + rr * math.sin(2 * math.pi * i / n), e) for i in range(n)], mt)
    for i in range(12):
        t = i * math.pi / 6
        m.h([F.p(c + x * math.cos(t) - y * math.sin(t), yc + x * math.sin(t) + y * math.cos(t), 0.6) for x, y in ((-0.08, 1.3), (0.08, 1.3), (0.08, 1.75), (-0.08, 1.75))], 'noir')
    m.d(F, c - 0.08, c + 0.08, yc - 0.2, yc + 1.4, 0.55, 0.62, 'noir'); m.d(F, c - 0.2, c + 1, yc - 0.09, yc + 0.09, 0.55, 0.62, 'noir')


def bulbe(cx, cz, y, r, n, cle):
    """dôme à bulbe, en anneaux"""
    prof = ((1, 0), (1.12, 0.5), (1.02, 1.05), (0.7, 1.45), (0.42, 1.65), (0.36, 2.1), (0.46, 2.35), (0.3, 2.7), (0, 3.6))
    for i in range(len(prof) - 1):
        (a, b), (c, d) = prof[i], prof[i + 1]
        m.tour(cx, cz, a * r, y + b * r, y + d * r, 'cuivre', c * r, n, cle=f'{cle}{i}')


def lanterne(F, L):
    m.arc(F, L / 2, 61.5, L * 0.45, 3.5, 0.1, 'vitrail', 0.25, 'moulure')
    m.d(F, 0, L, 67.2, 68, 0, 0.5, 'moulure')
    for a in (0, L - 0.5):
        m.d(F, a, a + 0.5, 60, 67, 0, 0.3, 'moulure')


m.tour(0, 0, 4.6, 60, 68, 'beffroi', n=8, cle='lant', detail=lanterne)
bulbe(0, 0, 68, 4.9, 8, 'bu')
for a in (-1, 1):
    for b in (-1, 1):
        m.tour(a * 5.6, b * 5.6, 1.5, 44, 50, 'beffroi', n=8, cle='pt')
        bulbe(a * 5.6, b * 5.6, 50, 1.6, 8, 'pb')
m.barre((0, 85, 0), (0, 89, 0), 0.3, 'or')
liste.append(m)

# ---------- Passerelle de la gare de Mons (x = en travers des voies, z = le long) ----------
m = Modele('passerelle', 1.2)
X0, X1 = -36, 30
m.boite(X0, X1, 8.5, 9.9, -5.5, 5.5, 'acierb', cle='tab', sans=())
F = Repere((X1, 0, -5.5), (-1, 0, 0))
for i in range(33):
    m.d(F, i * 2, i * 2 + 0.25, 8.5, 9.9, 0, 0.25, 'acierb')
n = 10
A = [(math.cos(math.pi * i / n) * 6, 9.9 + math.sin(math.pi * i / n) * 6.4) for i in range(n + 1)]
for i in range(n):  # voûte vitrée
    (z0, y0), (z1, y1) = A[i], A[i + 1]
    q = [(X0, y0, z0), (X1, y0, z0), (X1, y1, z1), (X0, y1, z1)]
    m.f(q, 'verre', f'voute{i}')
    P = [Vector(p) for p in q]
    nn = (P[1] - P[0]).cross(P[3] - P[0]).normalized() * 0.12
    a, b = P[0] + nn, P[3] + nn
    for k in range(int((X1 - X0) / 1.1)):
        x = X0 + k * 1.1
        m.h([(x, a.y, a.z), (x + 0.12, a.y, a.z), (x + 0.12, b.y, b.z), (x, b.y, b.z)], 'acierb')
    d = a + (b - a) * 0.06
    m.h([(X0, a.y, a.z), (X1, a.y, a.z), (X1, d.y, d.z), (X0, d.y, d.z)], 'acierb')
for k in range(16):  # côtes blanches qui dépassent
    x = X0 + k * (X1 - X0) / 15
    for i in range(n):
        (z0, y0), (z1, y1) = A[i], A[i + 1]
        g = 1.06
        m.barre((x, 9.9 + (y0 - 9.9) * g, z0 * g), (x, 9.9 + (y1 - 9.9) * g, z1 * g), 0.4, 'acierb')
    for s in (1, -1):
        m.barre((x, 9.9, 6.3 * s), (x, 8.6, 3.2 * s), 0.35, 'acierb')
for x in (-31, -17, 12, 25):  # poteaux en V hors des voies
    m.uboite(x - 1, x + 1, -0.5, 1.5, -1, 1, 'betonc')
    for s in (1, -1):
        for z in (3.5, -3.5):
            m.barre((x, -0.5, 0), (x + s * 2.6, 8.6, z), 0.55, 'acierb', 0.4)
liste.append(m)

# ---------- Gare de Tournai (z = le long du quai) ----------
m = Modele('gare_tournai', 2.2)


def corps(cle, z0, z1, W, H, ht, n, ny, pign=True, cotes=True):
    q = W / 2
    m.boite(-q, q, 0, H, z0, z1, 'briqueT', cle=cle, sans=('bas', 'haut') if cotes else ('bas', 'haut', 'avant', 'arriere'))
    m.toit(-q, q, z0, z1, H, ht, 'ardoise', 'briqueT' if pign else None, cle=cle + 'T', deb=0.35)
    L = z1 - z0
    F, P = Repere((q, 0, z1), (0, 0, -1)), Repere((-q, 0, z1), (1, 0, 0))
    if (cle, 'fait') in vus:
        return
    vus.add((cle, 'fait'))
    P = Repere((q, 0, z0), (-1, 0, 0))
    for G_, l, k in ((F, L, n), (P, W, 3)) if cotes else ((F, L, n),):
        m.d(G_, 0, l, 0, 1.0, 0, 0.14, 'socle')
        for y in (2.2, 3.4, 5.1, 6.6, 8.2):
            if y < H - 1:
                m.d(G_, 0, l, y, y + 0.22, 0, 0.06, 'blanc')
        m.d(G_, 0, l, H - 0.5, H - 0.15, 0, 0.25, 'blanc'); m.d(G_, 0, l, H - 0.15, H, 0, 0.45, 'zinc')
        for y in range(int(H / 0.6)):
            e = 0.45 if y % 2 else 0.32
            m.d(G_, 0, e, y * 0.6, y * 0.6 + 0.4, 0, 0.1, 'blanc'); m.d(G_, l - e, l, y * 0.6, y * 0.6 + 0.4, 0, 0.1, 'blanc')
        for i in range(k):
            a = (i + 0.5) * l / k
            for e in range(ny):
                y = 1.4 if e == 0 else 5.9
                pt = e == 0 and i % 3 == 1
                hd = (3.2 if pt else 2.0) if e == 0 else 1.6
                m.arc(G_, a, 0.2 if pt else y, 1.5, hd, 0.04, 'porte' if pt else 'vitre', 0.26, 'blanc')
                m.d(G_, a - 0.05, a + 0.05, 0.2 if pt else y, y + (2.6 if e == 0 else 2.2), 0.04, 0.12, 'blanc')
                m.d(G_, a - 0.75, a + 0.75, y + 1.9 - 0.4 * e, y + 2.0 - 0.4 * e, 0.04, 0.12, 'blanc')


vus = set()
corps('aile', 9, 24, 12, 9.4, 3.6, 5, 2, False, False); corps('aile', -24, -9, 12, 9.4, 3.6, 5, 2, False, False)
corps('pav', -33, -24, 14, 11, 5.5, 3, 2); corps('pav', 24, 33, 14, 11, 5.5, 3, 2)
corps('cen', -9, 9, 15, 13, 6.5, 5, 2)
# fronton de l'horloge, sur les deux faces
for s in (1, -1):
    x = 7.5 * s
    q = [(x + 0.25 * s, 11.5, 3.2 * s), (x + 0.25 * s, 11.5, -3.2 * s), (x + 0.25 * s, 15.2, -3.2 * s), (x + 0.25 * s, 17.8, 0), (x + 0.25 * s, 15.2, 3.2 * s)]
    m.f(q, 'briqueT', 'front')
    for k in (1, -1):
        a = [(x + 0.4 * s, 15, 3.5 * k), (x + 0.4 * s, 18.1, 0), (x - 5.2 * s, 18.1, 0), (x - 2.6 * s, 15, 3.5 * k)]
        m.f(a if k * s > 0 else a[::-1], 'ardoise', f'fT{k * s}')
        b = [(x + 0.25 * s, 11.5, 3.2 * k), (x + 0.25 * s, 15.2, 3.2 * k), (x - 2.6 * s, 15.2, 3.2 * k), (x - 0.2 * s, 11.5, 3.2 * k)]
        m.f(b if k * s < 0 else b[::-1], 'briqueT', f'fC{k * s}')
K = Repere((7.75, 0, 3.2), (0, 0, -1))
for rr, e, mt in ((1.35, 0.08, 'blanc'), (1.1, 0.12, 'horloge')):
    m.h([K.p(3.2 + rr * math.cos(2 * math.pi * i / 20), 14.6 + rr * math.sin(2 * math.pi * i / 20), e) for i in range(20)], mt)
m.d(K, 3.15, 3.25, 14.5, 15.4, 0.12, 0.15, 'noir'); m.d(K, 3.1, 3.8, 14.55, 14.65, 0.12, 0.15, 'noir')
m.d(K, 0, 6.4, 11.6, 12, 0, 0.15, 'blanc'); m.d(K, 0, 0.4, 11.5, 15.2, 0, 0.12, 'blanc'); m.d(K, 6, 6.4, 11.5, 15.2, 0, 0.12, 'blanc')
for z in (-20, -13, 13, 20):
    m.boite(-0.5, 0.5, 11.5, 14.6, z - 0.8, z + 0.8, 'briqueT', cle='chem', haut='zinc')
# marquise sur le quai, des deux côtés (le modèle est symétrique)
for s in (1, -1):
    q = [(6 * s, 4.6, 22), (10.2 * s, 4.1, 22), (10.2 * s, 4.1, -22), (6 * s, 4.6, -22)]
    for k, f in enumerate((q if s > 0 else q[::-1], q[::-1] if s > 0 else q)):
        m.uni(f, 'verre' if k == 0 else 'acierb')
    m.uboite(min(10.1 * s, 10.3 * s), max(10.1 * s, 10.3 * s), 3.75, 4.15, -22, 22, 'porte')
    for i in range(9):
        m.barre((9.7 * s, 0, -20 + i * 5), (9.7 * s, 4.1, -20 + i * 5), 0.16, 'porte')
liste.append(m)

# ---------- Chevalement de mine ----------
m = Modele('chevalement', 1.0)
Hc = 30


def pied(i, j, y):
    k = 3.4 - 1.5 * y / Hc
    return (i * k, y, j * k)


co = ((-1, -1), (1, -1), (1, 1), (-1, 1))
for i, j in co:
    m.barre(pied(i, j, 0), pied(i, j, Hc), 0.55, 'rouille', 0.4)
et = [0, 6, 12, 18, 24, Hc]
for a, b in zip(et, et[1:]):
    for k in range(4):
        p, q = co[k], co[(k + 1) % 4]
        m.barre(pied(*p, a), pied(*q, b), 0.22, 'rouille'); m.barre(pied(*q, a), pied(*p, b), 0.22, 'rouille')
        m.barre(pied(*p, b), pied(*q, b), 0.3, 'rouille')
m.uboite(-3.6, 3.6, Hc, Hc + 0.4, -2.8, 2.8, 'rouille')
for s in (1, -1):
    for x in (-3.5, -1.2, 1.2, 3.5):
        m.barre((x, Hc + 0.4, 2.7 * s), (x, Hc + 1.5, 2.7 * s), 0.08, 'rouille')
    m.barre((-3.5, Hc + 1.5, 2.7 * s), (3.5, Hc + 1.5, 2.7 * s), 0.08, 'rouille')
    # molettes à rayons
    z, r, cy, n = 1.1 * s, 2.7, Hc + 3.4, 18
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        m.barre((r * math.cos(a), cy + r * math.sin(a), z), (r * math.cos(b), cy + r * math.sin(b), z), 0.28, 'rouille')
        if i % 3 == 0:
            m.barre((0, cy, z), (r * math.cos(a), cy + r * math.sin(a), z), 0.1, 'rouille')
    for x in (-1.6, 1.6):
        m.barre((x, Hc + 0.4, z + 0.5 * s), (0, cy, z + 0.4 * s), 0.3, 'rouille')
    m.barre((21, 0, 3.6 * s), (1.6, Hc + 0.4, 1.9 * s), 0.8, 'rouille', 0.5)  # jambes de force
    m.barre((2.6, cy, z), (30, 8.4, z), 0.07, 'noir')  # câbles
for i in range(1, 6):
    f = lambda t: (21 - 19.4 * t, t * Hc, 3.6 - 1.7 * t)
    x, y, z = f(i / 6)
    m.barre((x, y, -z), (x, y, z), 0.3, 'rouille')
    if i < 5:
        m.barre((x, y, -z), f((i + 1) / 6), 0.2, 'rouille')
# bâtiment de la machine d'extraction
m.boite(28, 46, 0, 9, -7, 7, 'brique', cle='mac', sans=('bas', 'haut'))
m.toit(28, 46, -7, 7, 9, 4.5, 'ardoise', 'brique', axe='x', cle='macT')
for F, l, n in ((Repere((46, 0, -7), (-1, 0, 0)), 18, 5), (Repere((46, 0, 7), (0, 0, -1)), 14, 3)):
    for i in range(n):
        m.arc(F, (i + 0.5) * l / n, 1.8, 1.9, 4, 0.05, 'vitre', 0.3, 'blanc')
    m.d(F, 0, l, 8.4, 9, 0, 0.3, 'blanc'); m.d(F, 0, l, 0, 1, 0, 0.15, 'socle')
liste.append(m)

# ---------- Cimenterie (Antoing) ----------
m = Modele('cimenterie', 0.75)


def silo(F, L):
    for y in (9, 18, 27):
        m.d(F, 0, L, y, y + 0.25, 0, 0.12, 'beton')


for i in range(5):
    m.tour(-42 + i * 12.6, -24, 6, 0, 37, 'betonc', n=14, cle='silo', detail=silo if i == 0 else None, coif='beton')
m.boite(-48, 15, 37, 41.5, -26.5, -21.5, 'tole', cle='gal')  # galerie sur les silos
# tour de préchauffage : planchers, poteaux, cyclones
for k in range(8):
    y = 8 + k * 8
    m.boite(22, 40, y, y + 0.7, -9, 9, 'beton', cle='plan', sans=())
for x in (22.8, 31, 39.2):
    for z in (-8.2, 8.2):
        m.barre((x, 0, z), (x, 72, z), 1.3, 'betonc')
for k in range(0, 7):
    y = 8.7 + k * 8
    for z in (-8.2, 8.2):
        m.barre((22.8, y, z), (31, y + 7.3, z), 0.35, 'zinc'); m.barre((39.2, y, z), (31, y + 7.3, z), 0.35, 'zinc')
for k in range(4):
    for s in (1, -1):
        y = 18 + k * 13
        cx, cz = 31 + 3.6 * s * (1 if k % 2 else -1), 3.4 * s
        m.tour(cx, cz, 2.8, y, y + 5, 'zinc', n=10, cle='cyc', coif='zinc')
        m.tour(cx, cz, 0.7, y - 5, y, 'zinc', 2.8, n=10, cle='cyc2')
        m.barre((cx, y + 5, cz), (cx, y + 9, cz), 1.2, 'zinc')
m.boite(26, 36, 72, 78, -5, 5, 'tole', cle='edic')
# four rotatif
n = 12
for i in range(n):
    P = lambda x, y, k: (x, y + 2.3 * math.sin(2 * math.pi * k / n), 2.3 * math.cos(2 * math.pi * k / n) + 14)
    m.f([P(-52, 6, i), P(24, 10, i), P(24, 10, i + 1), P(-52, 6, i + 1)], 'rouille', 'four')
for x in (-45, -25, -5, 15):
    y = 6 + (x + 52) * 4 / 76
    m.boite(x - 2, x + 2, 0, y - 2, 11, 17, 'beton', cle='pile')
# cheminée rayée, hall, convoyeur
m.tour(50, -14, 3.6, 0, 84, 'betonc', 2.5, n=12, cle='che')
for k in range(4):
    m.tour(50, -14, 2.5 - k * 0.05, 84 + k * 5, 89 + k * 5, 'blancb' if k % 2 else 'rougeb', 2.45 - k * 0.05, n=12, cle=f'ch{k % 2}')
m.boite(-55, 30, 0, 17, 24, 52, 'tole', cle='hall', sans=('bas', 'haut'))
m.toit(-55, 30, 24, 52, 17, 5, 'tole', 'tole', axe='x', cle='hallT')
F = Repere((30, 0, 24), (-1, 0, 0))
for i in range(5):
    m.d(F, 5 + i * 17, 11 + i * 17, 0, 6.5, 0, 0.15, 'zinc')
m.d(F, 0, 85, 11, 13.5, 0, 0.1, 'vitre')
m.barre((-70, 6, 2), (-40, 39, -22), 3, 'tole')
for t in (0.25, 0.6):
    x, y, z = -70 + 30 * t, 6 + 33 * t, 2 - 24 * t
    m.barre((x - 1.5, 0, z), (x, y, z), 0.5, 'zinc'); m.barre((x + 1.5, 0, z), (x, y, z), 0.5, 'zinc')
m.tour(-74, 4, 15, 0, 11, 'beton', 0, n=14, cle='tas')
liste.append(m)

# ---------- Cheminée d'usine en brique (45 m, mise à l'échelle en hauteur) ----------
m = Modele('cheminee', 0.8)
m.tour(0, 0, 2.2, 0, 43, 'brique', 1.3, n=12, cle='f')
m.tour(0, 0, 1.3, 43, 43.6, 'brique', 1.65, n=12, cle='g')
m.tour(0, 0, 1.65, 43.6, 45, 'brique', 1.6, n=12, cle='h', coif='noir')
liste.append(m)

atlas('monuments', liste, 2048, dist=3.5, ext=1.5)
