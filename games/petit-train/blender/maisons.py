# Maisons belges, garage, église et gare de village : un seul atlas, modèles très légers (instanciés par milliers).
# Maisons : x = largeur (pignon), z = longueur (faîte). blender -b --python maisons.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *

vide()
Mat('brique', '#9c5440', 0.9, 'brique', '#7d3f30', '#b5a797', sol=1.2)
Mat('brique2', '#a8674a', 0.9, 'brique', '#8c5038', '#c0b4a2', sol=1.2)
Mat('brique3', '#7a4034', 0.9, 'brique', '#5f3029', '#a39a8e', sol=1.2)
Mat('crepi', '#e2dccb', 0.92, sale=0.35, sol=1.2)
Mat('crepi2', '#d8c9a4', 0.92, sale=0.35, sol=1.2)
Mat('pierre', '#8e959b', 0.75, sale=0.3, dist=0.3)  # pierre bleue
Mat('blanc', '#e9e7e0', 0.55, sale=0.12, dist=0.3)
Mat('boisf', '#4d3a2c', 0.6, sale=0.2, dist=0.3)
Mat('porte1', '#2d4a3c', 0.45, sale=0.1, dist=0.3)
Mat('porte2', '#6a2a24', 0.45, sale=0.1, dist=0.3)
Mat('porte3', '#33414f', 0.45, sale=0.1, dist=0.3)
Mat('tuile', '#a4553c', 0.85, 'tuile', '#83402e', '#4a2a20', sale=0.4)
Mat('tuile2', '#6e5048', 0.85, 'tuile', '#57403a', '#30241f', sale=0.4)
Mat('ardoise', '#59616b', 0.6, 'ardoise', '#474e57', '#2b3036', sale=0.35)
Mat('zinc', '#8b9196', 0.45, sale=0.3, dist=0.3)
Mat('vitre', '#1b242c', 0.08, sale=0.0, ao=0.6, dist=0.3)
Mat('rideau', '#b9b5aa', 0.25, sale=0.1, dist=0.3)
Mat('volet', '#d9d7d0', 0.6, 'lambris', '#cfccc4', '#8d8a84', sale=0.1, dist=0.3)
Mat('garage', '#c9ccca', 0.5, 'lambris', '#bfc2c0', '#808482', sale=0.2, dist=0.3)
Mat('bitume', '#4b4c4e', 0.95, sale=0.5)
Mat('bois', '#7b6248', 0.85, 'bardage', '#6a533c', '#3f3022', sale=0.3, sol=0.8)


def fenetre(m, F, a, y, w=1.1, h=1.5, cadre='blanc', linteau='pierre', volet=0):
    a0, a1 = a - w / 2, a + w / 2
    m.d(F, a0, a1, y, y + h, 0, 0.02, 'vitre')
    k = R.random()
    if k < 0.45:  # rideaux
        m.d(F, a0 + 0.05, a0 + w * 0.3, y, y + h, 0.02, 0.025, 'rideau')
        m.d(F, a1 - w * 0.3, a1 - 0.05, y, y + h, 0.02, 0.025, 'rideau')
    elif k < 0.65:
        m.d(F, a0, a1, y + h * 0.45, y + h, 0.02, 0.025, 'rideau')
    elif volet and k < 0.85:
        m.d(F, a0, a1, y + h * 0.3, y + h, 0.02, 0.05, 'volet')
    c = 0.07
    m.d(F, a0, a0 + c, y, y + h, 0, 0.06, cadre); m.d(F, a1 - c, a1, y, y + h, 0, 0.06, cadre)
    m.d(F, a0, a1, y, y + c, 0, 0.06, cadre); m.d(F, a0, a1, y + h - c, y + h, 0, 0.06, cadre)
    m.d(F, a - 0.03, a + 0.03, y, y + h, 0, 0.05, cadre)
    if h > 1.3:
        m.d(F, a0, a1, y + h * 0.7, y + h * 0.7 + 0.05, 0, 0.05, cadre)
    if linteau:
        m.d(F, a0 - 0.15, a1 + 0.15, y + h, y + h + 0.22, 0, 0.1, linteau)
        m.d(F, a0 - 0.1, a1 + 0.1, y - 0.12, y, 0, 0.16, linteau)


def porte(m, F, a, mat, w=1.0, h=2.2, linteau='pierre', base=0.45):
    a0, a1 = a - w / 2, a + w / 2
    m.d(F, a0, a1, base, base + h, 0, 0.03, mat)
    m.d(F, a0 + 0.15, a1 - 0.15, base + 1.15, base + h - 0.2, 0.03, 0.05, 'vitre')
    m.d(F, a0 + 0.15, a1 - 0.15, base + 0.2, base + 0.95, 0.03, 0.06, mat)
    m.d(F, a0, a1, base + h, base + h + 0.45, 0, 0.03, 'vitre')
    for x in (a0 - 0.12, a1):
        m.d(F, x, x + 0.12, base, base + h + 0.55, 0, 0.1, linteau)
    m.d(F, a0 - 0.2, a1 + 0.2, base + h + 0.45, base + h + 0.7, 0, 0.13, linteau)
    m.d(F, a0 - 0.2, a1 + 0.2, 0, base, 0, 0.3, 'pierre')


def facade(m, F, L, H, cols, portes=(), cadre='blanc', pm='porte1', lint='pierre', etages=2, socle=True, corniche=True, aveugle=(), volet=1):
    pas = L / cols
    if socle:
        m.d(F, 0, L, 0, 0.75, 0, 0.05, 'pierre')
    for c in range(cols):
        a = pas * (c + 0.5)
        for e in range(etages):
            if (c, e) in aveugle:
                continue
            y = 1.35 + e * 3.1
            if e == 0 and c in portes:
                porte(m, F, a, pm, linteau=lint)
            else:
                fenetre(m, F, a, y, min(1.25, pas * 0.5), 1.6 if e == 0 else 1.45, cadre, lint, volet)
    if corniche:
        m.d(F, 0, L, H - 0.35, H - 0.12, 0, 0.14, 'blanc')
        m.d(F, 0, L, H - 0.12, H, 0, 0.3, 'zinc')
    m.d(F, 0.1, 0.22, 0.2, H - 0.2, 0, 0.12, 'zinc')


def reperes(W, D):
    """façades : droite (+x), gauche, pignons avant (-z), arrière"""
    return (Repere((W / 2, 0, D / 2), (0, 0, -1)), Repere((W / 2, 0, -D / 2), (-1, 0, 0)))


def cheminee(m, x, z, y0, y1, mat='brique', w=0.6):
    m.boite(x - w / 2, x + w / 2, y0, y1, z - w * 0.7, z + w * 0.7, mat, cle='chem', haut='bitume')
    for dz in (-0.18, 0.18):
        m.hboite(x - 0.1, x + 0.1, y1, y1 + 0.25, z + dz - 0.1, z + dz + 0.1, 'tuile')


def lucarne(m, W, H, h, z, mat, toit):
    """petite lucarne sur le pan droit"""
    xm, y0 = W / 2 - 0.5, H + h * 0.12
    p = h / (W / 2)
    y1 = y0 + 1.35
    xin = lambda y: W / 2 - (y - H) / p
    for s in (1, -1):
        X = lambda x: s * x
        q = [(X(xm), y0, z + 0.75 * s), (X(xm), y0, z - 0.75 * s), (X(xm), y1, z - 0.75 * s), (X(xm), y1, z + 0.75 * s)]
        m.f(q, mat, 'lucF')
        if s == 1:
            F = Repere((xm, 0, z + 0.75), (0, 0, -1))
            fenetre(m, F, 0.75, y0 + 0.2, 1.0, 1.0, linteau=None)
        for k in (1, -1):
            a = [(X(xm), y0, z + 0.75 * k), (X(xm), y1, z + 0.75 * k), (X(xin(y1)), y1, z + 0.75 * k)]
            m.f(a if k * s < 0 else a[::-1], mat, f'lucC{k * s}')
        xr = max(0.05, xin(y1 + 0.45))
        for k in (1, -1):
            a = [(X(xm + 0.2), y1 - 0.08, z + 0.95 * k), (X(xm + 0.2), y1 + 0.45, z), (X(xr), y1 + 0.45, z), (X(xin(y1)), y1 - 0.08, z + 0.95 * k)]
            m.f(a if k * s > 0 else a[::-1], toit, f'lucT{k * s}')


def velux(m, W, H, h, z):
    p = math.hypot(h, W / 2)
    n = Vector((h, W / 2, 0)).normalized()
    v = Vector((-W / 2, h, 0)) / p
    o = Vector((W / 2, H, z))
    q = lambda a, b, e: tuple(o + v * a + Vector((0, 0, -1)) * b + n * e)
    m.h([q(1.4, -0.45, 0.06), q(1.4, 0.45, 0.06), q(2.6, 0.45, 0.06), q(2.6, -0.45, 0.06)], 'zinc')
    m.h([q(1.5, -0.36, 0.08), q(1.5, 0.36, 0.08), q(2.5, 0.36, 0.08), q(2.5, -0.36, 0.08)], 'vitre')


H = 7.2
liste = []


def maison(nom, W, D, mur, toit, h, cols, portes, pignon_cols=2, pm='porte1', lint='pierre', cadre='blanc', luc=(), ch=(), vel=()):
    m = Modele(nom)
    m.boite(-W / 2, W / 2, 0, H, -D / 2, D / 2, mur, cle='mur', sans=('bas', 'haut'))
    m.toit(-W / 2, W / 2, -D / 2, D / 2, H, h, toit, mur, cle='toit')
    L, P = reperes(W, D)
    facade(m, L, D, H, cols, portes, cadre, pm, lint)
    facade(m, P, W, H, pignon_cols, (), cadre, pm, lint, corniche=False)
    # ancres en fer et oculus du pignon
    fenetre(m, P, W / 2, H + 0.4, 0.8, 0.9, cadre, lint)
    for z in luc:
        lucarne(m, W, H, h, z, mur if mur.startswith('crepi') else 'ardoise', toit)
    for z in vel:
        velux(m, W, H, h, z)
    for x, z in ch:
        cheminee(m, x, z, H + h * 0.5, H + h + 1.1, 'brique' if mur.startswith('crepi') else mur)
    liste.append(m)


maison('maison_a', 6, 10, 'brique', 'tuile', 3.0, 3, (1,), 2, ch=((0.5, 3.6),), vel=(1.5,))
maison('maison_b', 7, 11, 'crepi', 'ardoise', 3.6, 4, (1,), 2, 'porte3', luc=(-2.4, 2.4), ch=((-0.6, 0),))
maison('maison_c', 5.6, 9, 'brique3', 'tuile2', 2.8, 3, (0,), 2, 'porte2', 'blanc', ch=((0.4, -3.4),))
maison('maison_d', 9, 14, 'brique2', 'tuile2', 4.2, 4, (2,), 3, 'porte1', 'blanc', 'boisf', luc=(-3.5, 3.5), ch=((0.5, 0),))

# rangée ouvrière (coron) : quatre logements, façades alternées
m = Modele('maison_rang')
W, D, h = 7, 22, 3.2
m.boite(-W / 2, W / 2, 0, H, -D / 2, D / 2, 'brique', cle='mur', sans=('bas', 'haut'))
m.toit(-W / 2, W / 2, -D / 2, D / 2, H, h, 'tuile', 'brique', cle='toit')
L, P = reperes(W, D)
for i, (mur, pm) in enumerate((('brique', 'porte1'), ('crepi2', 'porte2'), ('brique3', 'porte3'), ('crepi', 'porte2'))):
    F = Repere(L.p(i * 5.5, 0), (0, 0, -1))
    if i:
        m.d(F, 0, 5.5, 0, H, 0, 0.03, mur)
    F2 = Repere(F.p(0, 0, 0.03), (0, 0, -1))
    facade(m, F2, 5.5, H, 2, (i % 2,), pm=pm, lint='pierre' if i % 2 else 'blanc')
facade(m, P, W, H, 2, corniche=False)
for z in (-8.2, 0, 8.2):
    cheminee(m, 0.4, z, H + 2, H + h + 0.9)
velux(m, W, H, h, 4); velux(m, W, H, h, -6)
liste.append(m)

# garage / remise (h = 2.6)
m = Modele('garage')
m.boite(-1.75, 1.75, 0, 2.6, -3, 3, 'brique2', cle='mur', sans=('bas',), haut='bitume')
L, P = reperes(3.5, 6)
m.d(P, 0.45, 3.05, 0, 2.15, 0, 0.03, 'garage')
m.d(P, 0.3, 3.2, 2.15, 2.35, 0, 0.08, 'blanc')
for F, l in ((L, 6), (P, 3.5)):
    m.d(F, 0, l, 2.45, 2.6, 0, 0.1, 'zinc')
fenetre(m, L, 4.6, 1.2, 0.9, 0.7, linteau='blanc')
porte(m, L, 1.4, 'porte3', 0.9, 1.75, 'blanc', 0.1)
liste.append(m)

# église de village (h murs = 8) : nef + clocher à l'avant
m = Modele('eglise')
W, D, He = 10, 24, 8
m.boite(-W / 2, W / 2, 0, He, -D / 2, D / 2, 'brique2', cle='mur', sans=('bas', 'haut'))
m.toit(-W / 2, W / 2, -D / 2, D / 2, He, 6, 'ardoise', 'brique2', cle='toit')
L, P = reperes(W, D)
for i in range(5):
    a = 2.4 + i * 4.8
    m.arc(L, a, 2.4, 1.5, 2.6, 0.04, 'vitre', 0.22, 'pierre')
    m.d(L, a + 2.1, a + 2.7, 0, 6.6, 0, 0.5, 'pierre')
m.d(L, 0, D, 0, 0.9, 0, 0.12, 'pierre'); m.d(L, 0, D, He - 0.35, He, 0, 0.25, 'pierre')
m.boite(-2.4, 2.4, 0, 17, -D / 2 - 4.2, -D / 2 + 0.6, 'brique2', cle='tour', sans=('bas', 'haut'))
for F in (Repere((2.4, 0, -D / 2 + 0.6), (0, 0, -1)), Repere((2.4, 0, -D / 2 - 4.2), (-1, 0, 0))):
    for y in (6.2, 11.4, 16.6):
        m.d(F, 0, 4.8, y, y + 0.35, 0, 0.18, 'pierre')
    for a in (1.5, 3.3):
        m.arc(F, a, 12.6, 1.0, 2.0, 0.04, 'vitre', 0.18, 'pierre')
    for a in (0, 4.3):
        m.d(F, a, a + 0.5, 0, 17, 0, 0.12, 'pierre')
    m.arc(F, 2.4, 0.2, 1.8, 2.4, 0.04, 'porte2', 0.3, 'pierre')
m.tour(0, -D / 2 - 1.8, 3.75, 17, 28, 'ardoise', 0, 4, cle='fleche')
liste.append(m)

# gare de village : corps central à étage + deux ailes (z = le long du quai, x = vers les voies)
m = Modele('gare')
W = 9
m.boite(-W / 2, W / 2, 0, 7.4, -5, 5, 'brique2', cle='mur', sans=('bas', 'haut'))
m.toit(-W / 2, W / 2, -5, 5, 7.4, 3.4, 'ardoise', 'brique2', cle='toit')
for s in (1, -1):
    z0, z1 = (5, 14) if s > 0 else (-14, -5)
    m.boite(-W / 2 + 1, W / 2 - 1, 0, 4.4, z0, z1, 'brique2', cle='aile', sans=('bas', 'haut', 'avant' if s > 0 else 'arriere'))
    m.toit(-W / 2 + 1, W / 2 - 1, z0, z1, 4.4, 2.2, 'ardoise', 'brique2', cle='aileT')
L, P = reperes(W, 10)


def baie(F, a, y, w, hd, mat):
    m.arc(F, a, y, w, hd, 0.03, mat, 0.2, 'blanc')
    if mat == 'vitre':
        m.d(F, a - 0.04, a + 0.04, y, y + hd + w * 0.45, 0.03, 0.09, 'blanc')
        m.d(F, a - w / 2, a + w / 2, y + hd - 0.04, y + hd + 0.04, 0.03, 0.09, 'blanc')


def bandes(F, l, hs):
    m.d(F, 0, l, 0, 0.8, 0, 0.08, 'pierre')
    for y in hs:
        m.d(F, 0, l, y, y + 0.2, 0, 0.05, 'blanc')


bandes(L, 10, (2.0, 3.9, 5.2)); bandes(P, W, (2.0, 3.9, 5.2))
for i in range(3):
    a = 2 + i * 3
    baie(L, a, 0.3 if i == 1 else 1.2, 1.5, 2.4 if i == 1 else 1.5, 'porte1' if i == 1 else 'vitre')
    fenetre(m, L, a, 4.5, 1.2, 1.7, linteau='blanc')
    if i != 1:
        fenetre(m, P, 1.5 + i * 3, 5.0, 0.9, 1.5, linteau='blanc')
m.d(L, 0, 10, 7.05, 7.4, 0, 0.35, 'blanc')
m.arc(P, W / 2, 7.9, 1.0, 0.2, 0.04, 'blanc', 0.12, 'pierre')
A = Repere((W / 2 - 1, 0, 14), (0, 0, -1))
bandes(A, 9, (2.0,)); m.d(A, 0, 9, 4.1, 4.4, 0, 0.3, 'blanc')
for i in range(3):
    baie(A, 1.6 + i * 2.9, 1.2, 1.4, 1.4, 'vitre')
E = Repere((-W / 2 + 1, 0, 14), (1, 0, 0))
bandes(E, W - 2, (2.0,))
baie(E, 2, 1.2, 1.3, 1.4, 'vitre'); baie(E, 5, 1.2, 1.3, 1.4, 'vitre')
for x in (1, -1):
    cheminee(m, 0.6 * x, 3.6 * x, 9.4, 12)
liste.append(m)

atlas('maisons', liste, 2048, dist=1.2, ext=0.6)
