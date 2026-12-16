# Gare de Tournai (Henri Beyaert, 1879), d'après le plan réel (OpenStreetMap / PICC : 118 x 18 m) et les hauteurs
# mesurées (relief SPW 2021-2022) : tour centrale à l'horloge, deux ailes, deux pavillons d'angle. Le passage de la place
# au premier quai traverse le pavillon z < 0, sous le grand arc.
# Repère : -x = la place, +x = les voies, z = le long du quai, y = 0 au pied des murs.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *

vide()
G = dict(dist=3.0)
Mat('pierre', '#a29d93', 0.85, 'pierre', '#918c82', '#78746c', sale=0.55, sol=1.6, **G)
Mat('moul', '#aba69b', 0.85, 'pierre', '#9c978c', '#807b72', sale=0.6, dist=1.2)
Mat('rust', '#8d8980', 0.95, 'pierre', '#79756d', '#605c55', sale=0.45, sol=1.4, dist=0.5)
Mat('briq', '#9c5a45', 0.9, 'brique', '#854a39', '#a59c8c', sale=0.45, dist=1.5)
Mat('ardoise', '#4d5661', 0.55, 'ardoise', '#3e464f', '#2b3036', sale=0.35, **G)
Mat('zinc', '#8b959b', 0.45, sale=0.3, dist=0.5)
Mat('vitre', '#1b242c', 0.08, sale=0, ao=0.6, dist=0.4)
Mat('chassis', '#d9d5c8', 0.5, sale=0.1, dist=0.3)
Mat('porte', '#3b3029', 0.5, sale=0.1, dist=0.4)
Mat('acajou', '#5e3226', 0.5, sale=0.15, dist=0.4)
Mat('horloge', '#ece8db', 0.4, sale=0.05, dist=0.5)
Mat('noir', '#1c1d1f', 0.5, sale=0, ao=0)
Mat('enduit', '#c9bda3', 0.85, sale=0.5, dist=1.5)
Mat('lampe', '#fffdf0', 0.4, sale=0, ao=0)
m = Modele('tournai')
vus = set()


def neuf(c):
    if c in vus:
        return False
    vus.add(c)
    return True


RUE = lambda x, z0: Repere((x, 0, z0), (0, 0, 1))      # normale vers la place
QUAI = lambda x, z1: Repere((x, 0, z1), (0, 0, -1))    # normale vers les voies
BOUT = lambda s, x0, x1, z: Repere((x0, 0, z), (1, 0, 0)) if s > 0 else Repere((x1, 0, z), (-1, 0, 0))


def mur(F, a0, a1, y0, y1, mat, cle):
    m.f([F.p(a0, y0), F.p(a1, y0), F.p(a1, y1), F.p(a0, y1)], mat, cle)


def moulure(F, a0, a1, y0, y1, e, cle, b=0.0):
    """corniche en vrai relief : dessous, face, dessus (b : retour sur les côtés)"""
    P, ym = F.p, (y0 + y1) / 2
    m.f([P(a0 - b, y0, 0), P(a1 + b, y0, 0), P(a1 + b, ym, e), P(a0 - b, ym, e)], 'moul', cle + 's')
    m.f([P(a0 - b, ym, e), P(a1 + b, ym, e), P(a1 + b, y1, e), P(a0 - b, y1, e)], 'moul', cle + 'f')
    m.uni([P(a0 - b, y1, e), P(a1 + b, y1, e), P(a1 + b, y1 + 0.1, -0.1), P(a0 - b, y1 + 0.1, -0.1)], 'zinc')
    for a, s in ((a0 - b, 1), (a1 + b, -1)):
        q = [P(a, y0, 0), P(a, ym, e), P(a, y1, e), P(a, y1, 0)]
        m.uni(q if s > 0 else q[::-1], 'moul')


def bandes(F, a0, a1, y0, y1, pas=0.92, h=0.44):
    y = y0
    while y + h <= y1:
        m.d(F, a0, a1, y, y + h, 0, 0.05, 'moul')
        y += pas


def damier(F, a0, a1, y0, y1):
    """panneau de brique aux dés de pierre"""
    m.d(F, a0, a1, y0, y1, 0, 0.04, 'briq')
    n, k = round((a1 - a0) / 0.42), 3
    for i in range(n):
        for j in range(k):
            if (i + j) % 2:
                a, y = a0 + (i + 0.5) * (a1 - a0) / n, y0 + (j + 0.5) * (y1 - y0) / k
                m.d(F, a - 0.16, a + 0.16, y - 0.14, y + 0.14, 0, 0.1, 'moul')


def fen(F, a, y, w, h, cadre=0.2, fronton=None, meneau=True):
    """fenêtre à encadrement de pierre, croisée claire"""
    m.d(F, a - w / 2 - cadre, a + w / 2 + cadre, y - 0.22, y, 0, 0.2, 'moul')
    m.d(F, a - w / 2 - cadre, a + w / 2 + cadre, y + h, y + h + cadre * 1.3, 0, 0.16, 'moul')
    for s in (-1, 1):
        c = a + s * (w / 2 + cadre / 2)
        m.d(F, c - cadre / 2, c + cadre / 2, y, y + h, 0, 0.12, 'moul')
    m.d(F, a - w / 2, a + w / 2, y, y + h, 0, 0.06, 'vitre')
    for s in (-1, 1):
        c = a + s * (w / 2 - 0.04)
        m.d(F, c - 0.04, c + 0.04, y, y + h, 0.06, 0.1, 'chassis')
    for q in (y + 0.04, y + h * 0.68, y + h - 0.04):
        m.d(F, a - w / 2, a + w / 2, q - 0.04, q + 0.04, 0.06, 0.1, 'chassis')
    if meneau:
        m.d(F, a - 0.04, a + 0.04, y, y + h, 0.06, 0.1, 'chassis')
    if fronton:
        b = w / 2 + cadre + 0.25
        yy = y + h + cadre * 1.3 + 0.3
        for s in (-1, 1):
            c = a + s * (b - 0.2)
            m.d(F, c - 0.12, c + 0.12, yy - 0.75, yy, 0, 0.25, 'moul')
        m.d(F, a - b, a + b, yy, yy + 0.16, 0, 0.32, 'moul')
        tympan(F, a, b, yy + 0.16, (lambda t: 0.62 * (1 - abs(t))) if fronton == 'tri' else (lambda t: 0.75 * math.sqrt(max(0, 1 - t * t))))


def tympan(F, a, b, y, g, n=8, e0=0.12, e1=0.34, h=0.14):
    """fronton en relief : fond plein et rampant saillant"""
    for i in range(n):
        t0, t1 = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
        a0, a1, y0, y1 = a + t0 * b, a + t1 * b, y + g(t0), y + g(t1)
        m.h([F.p(a0, y, e0), F.p(a1, y, e0), F.p(a1, y1, e0), F.p(a0, y0, e0)], 'moul')
        m.h([F.p(a0, y0, e1), F.p(a1, y1, e1), F.p(a1, y1 + h, e1), F.p(a0, y0 + h, e1)], 'moul')
        m.h([F.p(a0, y0, 0), F.p(a1, y1, 0), F.p(a1, y1, e1), F.p(a0, y0, e1)], 'moul')


def porte(F, a, w=1.7, h=3.4):
    m.d(F, a - w / 2 - 0.25, a + w / 2 + 0.25, 0, h + 0.3, 0, 0.14, 'moul')
    m.d(F, a - w / 2, a + w / 2, 0, h, 0.14, 0.16, 'vitre')
    for q in (a - w / 2 + 0.06, a, a + w / 2 - 0.06):
        m.d(F, q - 0.06, q + 0.06, 0, h, 0.16, 0.22, 'porte')
    for q in (0.12, 1.0, 2.5, h - 0.06):
        m.d(F, a - w / 2, a + w / 2, q - 0.06, q + 0.06, 0.16, 0.22, 'porte')


def soubassement(F, a0, a1, y=2.0, trous=()):
    """moellons en bas, gros blocs au-dessus, interrompu aux portes"""
    xs = [a0]
    for c, w in sorted(trous):
        xs += [c - w / 2, c + w / 2]
    xs.append(a1)
    r = random.Random(int(a1 * 100))
    for i in range(0, len(xs), 2):
        b0, b1 = xs[i], xs[i + 1]
        if b1 - b0 < 0.2:
            continue
        m.d(F, b0, b1, 0, y, 0, 0.1, 'rust')
        m.d(F, b0, b1, 1.02, 1.2, 0, 0.24, 'moul')
        m.d(F, b0, b1, y, y + 0.2, 0, 0.2, 'moul')
        q, k = 1.22, 0
        while q + 0.36 <= y:
            x = b0 - (0.35 if k % 2 else 0)
            while x < b1 - 0.1:
                m.d(F, max(b0, x + 0.02), min(b1, x + 0.75), q, q + 0.36, 0.1, 0.16 + r.random() * 0.06, 'rust')
                x += 0.77
            q += 0.39
            k += 1


def balustres(F, a0, a1, y):
    m.d(F, a0, a1, y, y + 0.22, 0, 0.1, 'moul')
    m.d(F, a0, a1, y + 0.98, y + 1.16, 0, 0.16, 'moul')
    m.d(F, a0, a1, y + 0.22, y + 0.98, 0, 0.01, 'noir')
    n = int((a1 - a0) / 0.3)
    for i in range(n):
        a = a0 + (i + 0.5) * (a1 - a0) / n
        for q, l in ((0.22, 0.07), (0.4, 0.11), (0.6, 0.085), (0.8, 0.06)):
            m.d(F, a - l, a + l, y + q, y + q + 0.2, 0, 0.09, 'moul')


def croupe(x0, x1, z0, z1, y0, y1, dx, dz, cle, mat='ardoise'):
    """toit à quatre pans tronqué ; rend le rectangle du haut"""
    dxa, dxb = dx if isinstance(dx, tuple) else (dx, dx)
    X0, X1, Z0, Z1 = x0 + dxa, x1 - dxb, z0 + dz, z1 - dz
    m.f([(x0, y0, z0), (x0, y0, z1), (X0, y1, Z1), (X0, y1, Z0)], mat, cle + 'a')
    m.f([(x1, y0, z1), (x1, y0, z0), (X1, y1, Z0), (X1, y1, Z1)], mat, cle + 'b')
    m.f([(x0, y0, z1), (x1, y0, z1), (X1, y1, Z1), (X0, y1, Z1)], mat, cle + 'c')
    m.f([(x1, y0, z0), (x0, y0, z0), (X0, y1, Z0), (X1, y1, Z0)], mat, cle + 'd')
    return X0, X1, Z0, Z1


def plat(x0, x1, z0, z1, y, mat='zinc'):
    m.uni([(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)], mat)


def joue(E, a, y0, y1, e0, e1, s, mat='moul', cle=None):
    """petit mur de côté (s = 1 : vers a négatif)"""
    q = [E.p(a, y0, e0), E.p(a, y0, e1), E.p(a, y1, e1), E.p(a, y1, e0)]
    q = q if s > 0 else q[::-1]
    m.f(q, mat, cle) if cle else m.uni(q, mat)


def fronton_arc(F, a, w, y, h, e0, e1, cle, n=6):
    """lucarne : tympan en arc et sa couverture"""
    P = F.p
    T = [(a - w / 2 + w * i / n, y + h * math.sqrt(max(0, 1 - (2 * i / n - 1) ** 2))) for i in range(n + 1)]
    m.f([P(*q, e1) for q in T[::-1]], 'moul', cle + 't')
    if neuf(cle + 't'):
        g = lambda t: h * math.sqrt(max(0, 1 - t * t)) - 0.3
        for i in range(n):
            (p, q), (r, s) = T[i], T[i + 1]
            m.h([P(p, max(y, q - 0.3), e1 + 0.2), P(r, max(y, s - 0.3), e1 + 0.2), P(r, s, e1 + 0.2), P(p, q, e1 + 0.2)], 'moul')
        m.arc(F, a, y + 0.25, 0.5, 0.15, e1 + 0.03, 'moul', 0.16, 'moul')
    for i in range(n):
        (p, q), (r, s) = T[i], T[i + 1]
        m.uni([P(p, q, e1 + 0.2), P(r, s, e1 + 0.2), P(r, s, e0), P(p, q, e0)], 'zinc')
        m.uni([P(p, q - 0.2, e1 + 0.2), P(r, s - 0.2, e1 + 0.2), P(r, s, e1 + 0.2), P(p, q, e1 + 0.2)], 'moul')


# ---------- Ailes : deux étages, avant-corps à lucarne, balustrade ----------
def aile(z0):
    L = 29.0
    F, Q = RUE(-4, z0), QUAI(9, z0 + L)
    mur(F, 0, L, 0, 9.2, 'pierre', 'ailR')
    if neuf('ailR'):
        soubassement(F, 0, L, 2.0)
        for c in (2.9, 14.5, 26.1):
            for k in (-1, 0, 1):
                fen(F, c + k * 1.62, 2.45, 1.05, 2.1, 0.18)
                fen(F, c + k * 1.62, 5.75, 1.05, 2.0, 0.18)
        m.d(F, 0, L, 5.0, 5.25, 0, 0.16, 'moul')
    moulure(F, 0, L, 8.7, 9.3, 0.45, 'ailC')
    mur(F, 0, L, 9.3, 10.5, 'pierre', 'ailB')
    if neuf('ailB'):
        for a0, a1 in ((0.1, 5.7), (11.8, 17.2), (23.3, L - 0.1)):
            balustres(F, a0, a1, 9.3)
    m.uni([F.p(0, 10.5, 0), F.p(L, 10.5, 0), F.p(L, 10.5, -0.5), F.p(0, 10.5, -0.5)], 'moul')
    m.uni([F.p(L, 9.6, -0.5), F.p(0, 9.6, -0.5), F.p(0, 10.5, -0.5), F.p(L, 10.5, -0.5)], 'moul')
    # avant-corps : porte, fenêtre, lucarne à fronton cintré
    for b in (8.75, 20.25):
        E = RUE(-4.7, z0 + b - 2.75)
        mur(E, 0, 5.5, 0, 9.2, 'briq', 'corR')
        joue(E, 0, 0, 9.2, -0.7, 0, 1, 'moul', 'corG')
        joue(E, 5.5, 0, 9.2, -0.7, 0, -1, 'moul', 'corG')
        if neuf('corR'):
            soubassement(E, 0, 5.5, 2.0, [(2.75, 2.0)])
            for a0, a1 in ((0, 1.5), (4.0, 5.5)):
                bandes(E, a0 - 0.02, a1 + 0.02, 2.3, 8.4)
            m.d(E, 1.5, 4.0, 2.2, 8.6, 0, 0.05, 'pierre')
            porte(E, 2.75, 1.3, 2.7)
            fen(E, 2.75, 3.45, 1.3, 0.9, 0.22, None, False)
            fen(E, 2.75, 5.75, 1.2, 2.0, 0.22)
        moulure(E, 0, 5.5, 8.7, 9.3, 0.5, 'corC', 0.25)
        mur(E, 0.5, 5.0, 9.3, 11.6, 'moul', 'lucR')
        joue(E, 0.5, 9.3, 11.6, -2.6, 0, 1)
        joue(E, 5.0, 9.3, 11.6, -2.6, 0, -1)
        if neuf('lucR'):
            for a in (1.95, 3.55):
                fen(E, a, 9.75, 0.95, 1.4, 0.15)
            for a in (0.75, 4.75):
                m.d(E, a - 0.22, a + 0.22, 9.3, 11.4, 0, 0.3, 'moul')
            m.d(E, 0.4, 5.1, 11.35, 11.6, 0, 0.35, 'moul')
        fronton_arc(E, 2.75, 5.1, 11.6, 1.35, -3.8, 0.1, 'luc')
    # côté quai
    mur(Q, 0, L, 0, 10.3, 'briq', 'ailQ')
    if neuf('ailQ'):
        n = 8
        soubassement(Q, 0, L, 1.0, [((i + 0.5) * L / n, 2.1) for i in range(n) if i % 3 == 1])
        for i in range(n):
            a = (i + 0.5) * L / n
            if i % 3 == 1:
                porte(Q, a, 1.6, 3.3)
            else:
                fen(Q, a, 1.45, 1.5, 2.3, 0.25)
            fen(Q, a, 5.75, 1.5, 2.2, 0.25)
        for i in range(n + 1):
            a = min(L - 0.4, max(0.4, i * L / n))
            m.d(Q, a - 0.4, a + 0.4, 1.2, 9.6, 0, 0.1, 'briq')
            bandes(Q, a - 0.42, a + 0.42, 1.3, 9.2)
            m.d(Q, a - 0.42, a + 0.42, 9.2, 9.6, 0, 0.16, 'moul')
        for y in (4.6, 5.15, 8.5):
            m.d(Q, 0, L, y, y + 0.28, 0, 0.14, 'moul')
    moulure(Q, 0, L, 9.8, 10.4, 0.45, 'ailK')
    # toit brisé, terrasse de zinc et verrières
    z1 = z0 + L
    m.f([(-3.4, 9.6, z0), (-3.4, 9.6, z1), (0.6, 15.6, z1), (0.6, 15.6, z0)], 'ardoise', 'ailT')
    m.f([(9.0, 10.4, z1), (9.0, 10.4, z0), (5.2, 15.6, z0), (5.2, 15.6, z1)], 'ardoise', 'ailU')
    plat(0.6, 5.2, z0, z1, 15.6)
    for k in (5.5, 14.5, 23.5):
        m.uboite(1.9, 3.9, 15.6, 15.95, z0 + k - 1.6, z0 + k + 1.6, 'vitre')
    for k in (4, 11.5, 17.5, 25):
        m.uboite(7.0, 8.0, 11.6, 12.5, z0 + k - 0.45, z0 + k + 0.45, 'zinc')


aile(-43.0)
aile(14.0)

# ---------- Pavillons d'angle : grand arc, fronton, toit d'ardoise à pan coupé ----------
R_, YS, ZA = 2.1, 5.2, 8.0  # rayon du passage, hauteur des naissances, axe (au milieu du pavillon)
B_, AV = 4.3, 0.35  # avant-corps du grand arc : demi-largeur, saillie (photo de la façade côté place)


def arche(F, a0, a1, y1, cle, mat):
    """mur percé de l'arc du passage"""
    mur(F, a0, ZA - R_, 0, y1, mat, cle + 'g')
    mur(F, ZA + R_, a1, 0, y1, mat, cle + 'd')
    n = 8
    for i in range(n):
        a, b = math.pi - math.pi * i / n, math.pi - math.pi * (i + 1) / n
        p, q = (ZA + R_ * math.cos(a), YS + R_ * math.sin(a)), (ZA + R_ * math.cos(b), YS + R_ * math.sin(b))
        m.f([F.p(*p), F.p(*q), F.p(q[0], y1), F.p(p[0], y1)], mat, f'{cle}{i}')


def dessin_arc(F):
    """archivolte, clef, piédroits"""
    n = 13
    for i in range(n):
        a, b = math.pi * i / n + 0.012, math.pi * (i + 1) / n - 0.012
        for r0, r1, e in ((R_ + 0.02, R_ + 0.62, 0.16), (R_ + 0.62, R_ + 1.1, 0.28)):
            q = [(ZA + r * math.cos(t), YS + r * math.sin(t)) for r, t in ((r0, a), (r1, a), (r1, b), (r0, b))]
            m.h([F.p(*k, e) for k in q], 'moul')
            for k in range(4):
                u, v = q[k], q[(k + 1) % 4]
                m.h([F.p(*u, 0), F.p(*v, 0), F.p(*v, e), F.p(*u, e)], 'moul')
    for s in (-1, 1):
        a = ZA + s * (R_ + 0.47)
        m.d(F, a - 0.45, a + 0.45, 2.9, YS - 0.25, 0, 0.16, 'moul')
        m.d(F, a - 0.47, a + 0.55, YS - 0.25, YS + 0.02, 0, 0.3, 'moul')
        m.d(F, a - 0.47, a + 0.55, 2.9, 3.2, 0, 0.26, 'moul')
    m.d(F, ZA - 0.34, ZA + 0.34, YS + R_ + 0.02, YS + R_ + 1.3, 0, 0.42, 'moul')
    m.d(F, ZA - 0.62, ZA + 0.62, YS + R_ + 1.3, YS + R_ + 1.62, 0, 0.3, 'chassis')


def pavillon(z0, ouvert):
    L, x0, x1 = 16.0, -7.5, 9.0
    W = x1 - x0
    z1 = z0 + L
    F, Q = RUE(x0, z0), QUAI(x1, z1)
    nom = 'pas' if ouvert else 'pav'
    for G_, k in ((F, 'R'), (Q, 'Q')):
        A = Repere(G_.p(0, 0, AV), G_.t)  # avant-corps
        mur(G_, 0, ZA - B_, 0, 9.4, 'briq', nom + 'G')
        mur(G_, ZA + B_, L, 0, 9.4, 'briq', nom + 'D')
        if ouvert:
            arche(A, ZA - B_, ZA + B_, 9.4, nom + k, 'briq')
        else:
            mur(A, ZA - B_, ZA + B_, 0, 9.4, 'briq', nom + 'R')
        joue(A, ZA - B_, 0, 9.4, -AV, 0, 1, 'moul')
        joue(A, ZA + B_, 0, 9.4, -AV, 0, -1, 'moul')
        if neuf(nom + 'G'):
            for a0, a1, c, p in ((0, ZA - B_, 2.3, 0.5), (ZA + B_, L, L - 2.3, L - 0.5)):
                soubassement(G_, a0, a1, 2.7)
                bandes(G_, a0, a1, 3.1, 9.0)
                m.d(G_, p - 0.5, p + 0.5, 2.9, 8.9, 0, 0.1, 'pierre')
                m.d(G_, c - 0.9, c + 0.9, 1.2, 2.6, 0, 0.24, 'moul')
                m.d(G_, c - 0.55, c - 0.1, 0.35, 0.75, 0, 0.26, 'noir')  # soupiraux
                m.d(G_, c + 0.1, c + 0.55, 0.35, 0.75, 0, 0.26, 'noir')
                fen(G_, c, 2.6, 1.3, 1.9, 0.3, 'tri')
                fen(G_, c, 6.25, 1.3, 1.9, 0.3)
                m.d(G_, c - 0.16, c + 0.16, 8.15, 8.75, 0, 0.26, 'moul')
        if ouvert or neuf(nom + 'R'):
            soubassement(A, ZA - B_, ZA + B_, 2.7, [(ZA, 2 * R_ + 0.04)])
            bandes(A, ZA - B_, ZA - R_ - 1.05, 3.1, 9.0)
            bandes(A, ZA + R_ + 1.05, ZA + B_, 3.1, 9.0)
            dessin_arc(A)
            if not ouvert:
                q = [(ZA - R_, 0.2), (ZA + R_, 0.2), (ZA + R_, YS)] + [(ZA + R_ * math.cos(math.pi * i / 12), YS + R_ * math.sin(math.pi * i / 12)) for i in range(1, 12)] + [(ZA - R_, YS)]
                m.h([A.p(*k2, 0.06) for k2 in q], 'vitre')
                for a in (-R_ + 0.06, -0.7, 0.7, R_ - 0.06):
                    m.d(A, ZA + a - 0.06, ZA + a + 0.06, 0.2, YS + (1.9 if abs(a) < 1 else 0), 0.06, 0.14, 'acajou')
                for y in (0.3, 2.7, YS):
                    m.d(A, ZA - R_, ZA + R_, y - 0.1, y + 0.1, 0.06, 0.14, 'acajou')
        if ouvert and k == 'R':  # imposte vitrée en bois, en retrait sous l'arc
            e = -0.75
            T = [(ZA + (R_ + 0.02) * math.cos(math.pi * i / 8), YS + (R_ + 0.02) * math.sin(math.pi * i / 8)) for i in range(9)]
            q = [A.p(*t, e) for t in T]
            m.uni(q, 'vitre')
            m.uni([A.p(*t, e - 0.04) for t in T[::-1]], 'vitre')
            c0, c1 = A.p(ZA - R_, YS - 0.75, e - 0.12), A.p(ZA + R_, YS + 0.02, e + 0.12)
            m.uboite(min(c0[0], c1[0]), max(c0[0], c1[0]), YS - 0.75, YS + 0.02, min(c0[2], c1[2]), max(c0[2], c1[2]), 'acajou')
            for a in (-0.72, 0.72):
                m.barre(A.p(ZA + a, YS, e), A.p(ZA + a, YS + 1.96, e), 0.14, 'acajou')
            for i in range(8):
                m.barre(A.p(ZA + (R_ - 0.08) * math.cos(math.pi * i / 8), YS + (R_ - 0.08) * math.sin(math.pi * i / 8), e), A.p(ZA + (R_ - 0.08) * math.cos(math.pi * (i + 1) / 8), YS + (R_ - 0.08) * math.sin(math.pi * (i + 1) / 8), e), 0.2, 'acajou')
        # corniche, attique
        moulure(G_, 0, L, 9.2, 9.9, 0.55, 'pavC', 0.4)
        moulure(A, ZA - B_, ZA + B_, 9.2, 9.9, 0.55, 'avaC', 0.35)
        mur(G_, 0, L, 9.9, 12.2, 'pierre', 'pavA')
        if neuf('pavA'):
            damier(G_, 1.2, 3.4, 10.5, 11.6)
            damier(G_, L - 3.4, L - 1.2, 10.5, 11.6)
            for a in (0.55, L - 0.55):
                m.d(G_, a - 0.3, a + 0.3, 9.9, 12.0, 0, 0.1, 'briq')
                bandes(G_, a - 0.32, a + 0.32, 10.0, 12.0)
        moulure(G_, 0, L, 12.0, 12.35, 0.35, 'pavD', 0.3)
        # corps du fronton
        E = Repere(G_.p(ZA - B_, 0, AV), G_.t)
        mur(E, 0, 2 * B_, 9.9, 13.4, 'briq', 'froR')
        if neuf('froR'):
            for a in (B_ - 1.95, B_, B_ + 1.95):
                fen(E, a, 10.3, 1.05, 2.15, 0.2, None, False)
            for a0, a1 in ((0, B_ - 2.7), (B_ - 1.2, B_ - 0.75), (B_ + 0.75, B_ + 1.2), (B_ + 2.7, 2 * B_)):
                bandes(E, a0, a1, 10.35, 12.6)
            m.d(E, 0, 2 * B_, 9.9, 10.2, 0, 0.12, 'moul')
            m.d(E, 0, 2 * B_, 12.75, 13.4, 0, 0.12, 'moul')
        joue(E, 0, 9.9, 13.4, -1.5, 0, 1, 'moul', 'froS')
        joue(E, 2 * B_, 9.9, 13.4, -1.5, 0, -1, 'moul', 'froS')
        m.f([E.p(-0.35, 13.4, 0.1), E.p(2 * B_ + 0.35, 13.4, 0.1), E.p(B_, 15.3, 0.1)], 'moul', 'froT')
        if neuf('froT'):
            for s in (-1, 1):
                a, b = B_ + s * (B_ + 0.35), B_
                q = [E.p(a, 13.4, 0.4), E.p(a - s * 0.7, 13.4, 0.4), E.p(b, 15.0, 0.4), E.p(b, 15.3, 0.4)]
                m.h(q if s < 0 else q[::-1], 'moul')
                m.h([E.p(a - s * 0.7, 13.4, 0.1), E.p(b, 15.0, 0.1), E.p(b, 15.0, 0.4), E.p(a - s * 0.7, 13.4, 0.4)], 'moul')
            m.d(E, B_ - 0.4, B_ + 0.4, 13.7, 14.4, 0.1, 0.22, 'moul')
        for s in (-1, 1):
            a = B_ + s * (B_ + 0.45)
            q = [E.p(a, 13.35, 0.45), E.p(B_, 15.35, 0.45), E.p(B_, 15.35, -5.2), E.p(a, 13.35, -4.0)]
            m.uni(q if s < 0 else q[::-1], 'zinc')
            w = [E.p(a, 13.05, 0.45), E.p(B_, 15.05, 0.45), E.p(B_, 15.35, 0.45), E.p(a, 13.35, 0.45)]
            m.uni(w if s < 0 else w[::-1], 'moul')
        # œils-de-bœuf de part et d'autre du fronton
        for a in (2.0, L - 2.0):
            T = [(a + 0.55 * math.cos(math.pi * i / 4 + 0.3927), 13.95 + 0.55 * math.sin(math.pi * i / 4 + 0.3927)) for i in range(8)]
            m.uni([G_.p(*t, -0.55) for t in T], 'moul')
            m.uni([G_.p(a + (t[0] - a) * 0.62, 13.95 + (t[1] - 13.95) * 0.62, -0.53) for t in T], 'vitre')
            for i in range(8):
                p, q = T[i], T[(i + 1) % 8]
                m.uni([G_.p(*p, -0.55), G_.p(*p, -2.3), G_.p(*q, -2.3), G_.p(*q, -0.55)], 'zinc')
        if k == 'R' and ouvert:  # balcon et hampe
            for y in (10.2, 11.05):
                m.barre(E.p(B_ - 0.75, y, 0.45), E.p(B_ + 0.75, y, 0.45), 0.05, 'noir')
            for a in (-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75):
                m.barre(E.p(B_ + a, 10.2, 0.45), E.p(B_ + a, 11.05, 0.45), 0.03, 'noir')
            for a in (-0.75, 0.75):
                m.barre(E.p(B_ + a, 11.05, 0.45), E.p(B_ + a, 11.05, 0), 0.04, 'noir')
            m.barre(E.p(B_, 10.2, 0.55), E.p(B_, 16.4, 0.55), 0.08, 'noir')
    # côtés
    for s, z in ((1, z1), (-1, z0)):
        E = BOUT(s, x0, x1, z)
        mur(E, 0, W, 0, 9.4, 'briq', 'cotR')
        if neuf('cotR'):
            soubassement(E, 0, W, 2.7)
            bandes(E, 0, W, 3.1, 9.0)
            for a in (0.5, W - 0.5):
                m.d(E, a - 0.5, a + 0.5, 2.9, 8.9, 0, 0.1, 'pierre')
            for a in (3.1, 6.6, W - 6.6, W - 3.1):
                m.d(E, a - 0.9, a + 0.9, 1.2, 2.6, 0, 0.24, 'moul')
                fen(E, a, 2.6, 1.3, 1.9, 0.3, 'tri')
                fen(E, a, 6.25, 1.3, 1.9, 0.3)
        moulure(E, 0, W, 9.2, 9.9, 0.55, 'cotC', 0.4)
        mur(E, 0, W, 9.9, 12.2, 'pierre', 'cotA')
        if neuf('cotA'):
            for a0 in (1.3, 6.3, 11.3):
                damier(E, a0, a0 + 3.9, 10.5, 11.6)
        moulure(E, 0, W, 12.0, 12.35, 0.35, 'cotD', 0.3)
    X0, X1, Z0, Z1 = croupe(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2, 12.4, 17.4, 3.3, 3.3, 'pavT')
    m.uboite(X0 - 0.15, X1 + 0.15, 17.25, 17.45, Z0 - 0.15, Z1 + 0.15, 'zinc')
    q = croupe(X0 - 0.15, X1 + 0.15, Z0 - 0.15, Z1 + 0.15, 17.45, 19.2, 3.2, 3.2, 'pavZ', 'zinc')
    plat(*q, 19.2)
    m.boite(x1 - 4.2, x1 - 2.6, 14.5, 20.6, z0 + 4.2, z0 + 5.2, 'briq', cle='chem', haut='moul')
    if ouvert:  # voûte, pilastres et lampes du passage
        zc = z0 + ZA
        x0, x1, W = x0 - AV, x1 + AV, W + 2 * AV
        for s in (-1, 1):
            E = Repere((x0, 0, zc - R_), (1, 0, 0)) if s > 0 else Repere((x1, 0, zc + R_), (-1, 0, 0))
            mur(E, 0, W, 0, YS, 'enduit', 'tun')
            if neuf('tun'):
                m.d(E, 0, W, 0, 1.5, 0, 0.05, 'pierre')
                m.d(E, 0, W, 1.5, 1.66, 0, 0.1, 'moul')
                for i in range(6):
                    a = 0.4 + i * (W - 0.8) / 5
                    m.d(E, a - 0.35, a + 0.35, 0, YS, 0, 0.14, 'briq')
                    bandes(E, a - 0.36, a + 0.36, 0.2, YS - 0.3)
                m.d(E, 0, W, YS - 0.3, YS, 0, 0.2, 'moul')
        n = 8
        for i in range(n):
            a, b = math.pi * i / n, math.pi * (i + 1) / n
            p, q = (zc + R_ * math.cos(a), YS + R_ * math.sin(a)), (zc + R_ * math.cos(b), YS + R_ * math.sin(b))
            m.f([(x1, p[1], p[0]), (x0, p[1], p[0]), (x0, q[1], q[0]), (x1, q[1], q[0])], 'enduit', 'vou')
        for i in range(4):
            x = x0 + (i + 0.5) * W / 4
            m.uboite(x - 0.22, x + 0.22, YS + 0.75, YS + 1.15, zc - 0.22, zc + 0.22, 'lampe')
            m.barre((x, YS + 1.1, zc), (x, YS + R_, zc), 0.05, 'noir')


pavillon(-59.0, True)
pavillon(43.0, False)

# ---------- Corps central : bas-côtés ----------
for s in (-1, 1):
    z0, z1 = (9.0, 14.0) if s > 0 else (-14.0, -9.0)
    F = RUE(-9, z0)
    mur(F, 0, 5, 0, 10.4, 'briq', 'basR')
    if neuf('basR'):
        soubassement(F, 0, 5, 2.8)
        bandes(F, 0, 5, 3.1, 10.0)
        m.d(F, 1.1, 3.9, 3.0, 10.0, 0, 0.06, 'pierre')
        for a in (1.85, 3.15):
            fen(F, a, 3.4, 0.9, 1.7, 0.2)
            fen(F, a, 6.1, 0.9, 2.9, 0.2)
    moulure(F, 0, 5, 10.0, 10.7, 0.5, 'basC')
    mur(F, 0, 5, 10.7, 13.2, 'pierre', 'basA')
    if neuf('basA'):
        damier(F, 1.1, 3.9, 11.3, 12.5)
    moulure(F, 0, 5, 13.0, 13.4, 0.35, 'basD')
    E = BOUT(s, -9, 9, 14.0 * s)
    mur(E, 0, 18, 0, 13.2, 'briq', 'basS')
    if neuf('basS'):
        soubassement(E, 0, 18, 2.8)
        bandes(E, 0, 18, 3.1, 12.9)
    moulure(E, 0, 18, 13.0, 13.4, 0.35, 'basE', 0.3)
    q = [(-9, 13.4, 14 * s), (9, 13.4, 14 * s), (6.5, 15.9, 11.5 * s), (-6, 15.9, 11.5 * s)]
    m.f(q if s > 0 else q[::-1], 'ardoise', 'basT')
    q = [(-9, 13.4, 9 * s), (-9, 13.4, 14 * s), (-6, 15.9, 11.5 * s), (-6, 15.9, 9 * s)]
    m.f(q if s > 0 else q[::-1], 'ardoise', 'basU%d' % s)
    q = [(9, 13.4, 14 * s), (9, 13.4, 9 * s), (6.5, 15.9, 9 * s), (6.5, 15.9, 11.5 * s)]
    m.f(q if s > 0 else q[::-1], 'ardoise', 'basV%d' % s)
    plat(-6, 6.5, min(9 * s, 11.5 * s), max(9 * s, 11.5 * s), 15.9)

# ---------- Tour à l'horloge ----------
F = RUE(-9, -9)
mur(F, 0, 18, 0, 15.9, 'briq', 'touR')
soubassement(F, 0, 18, 2.8, [(2.75, 2.9), (15.25, 2.9)])
for a0, a1 in ((0, 5.5), (12.5, 18)):
    bandes(F, a0, a1, 3.1, 15.4)
    c = (a0 + a1) / 2
    m.d(F, c - 1.45, c + 1.45, 0, 5.8, 0, 0.14, 'moul')     # grande porte
    m.d(F, c - 1.15, c + 1.15, 0, 5.4, 0.14, 0.16, 'noir')
    m.d(F, c - 0.95, c + 0.95, 0, 2.9, 0.16, 0.2, 'vitre')
    m.d(F, c - 1.1, c + 1.1, 3.2, 5.2, 0.16, 0.2, 'vitre')
    for a in (c - 1.05, c - 0.5, c + 0.5, c + 1.05, c):
        m.d(F, a - 0.05, a + 0.05, 0, 2.9, 0.2, 0.26, 'chassis')
    m.d(F, c - 1.15, c + 1.15, 2.9, 3.2, 0.16, 0.28, 'chassis')
    m.d(F, c - 1.9, c + 1.9, 6.0, 6.3, 0, 0.5, 'moul')
    m.d(F, c - 1.5, c + 1.5, 6.3, 8.3, 0, 0.12, 'moul')
    for k in (-1.45, 1.45):
        m.d(F, c + k - 0.2, c + k + 0.2, 6.3, 8.3, 0, 0.3, 'moul')
    m.d(F, c - 1.8, c + 1.8, 8.3, 8.5, 0, 0.45, 'moul')
    tympan(F, c, 1.8, 8.5, lambda t: 0.95 * math.sqrt(max(0, 1 - t * t)), 10, 0.15, 0.45)
    m.d(F, c - 1.5, c + 1.5, 11.0, 15.2, 0, 0.06, 'pierre')  # fenêtres jumelées sous la corniche
    for a in (c - 0.65, c + 0.65):
        fen(F, a, 12.2, 0.95, 2.6, 0.18, None, False)
m.d(F, 5.7, 12.3, 2.9, 9.9, 0, 0.05, 'pierre')               # baies du milieu
for i in range(5):
    a = 9 + (i - 2) * 1.3
    fen(F, a, 3.4, 1.0, 1.8, 0.14, None, False)
    fen(F, a, 6.0, 1.0, 2.9, 0.14, None, False)
    m.d(F, a - 0.22, a + 0.22, 9.25, 9.85, 0, 0.16, 'moul')
for i in range(6):
    a = 9 + (i - 2.5) * 1.3
    m.d(F, a - 0.11, a + 0.11, 5.8, 8.9, 0, 0.3, 'moul')
# grande baie en éventail
m.d(F, 4.9, 13.1, 10.7, 15.5, 0, 0.03, 'pierre')
C = lambda r, t: (9 + r * math.cos(t), 10.9 + r * math.sin(t))
m.h([F.p(*C(3.25, math.pi * i / 24), 0.06) for i in range(25)], 'vitre')
for r0, r1, e, n in ((3.2, 3.6, 0.2, 24), (3.6, 4.1, 0.36, 24), (1.85, 2.02, 0.2, 18), (0.02, 0.42, 0.26, 10)):
    for i in range(n):
        a, b = math.pi * i / n, math.pi * (i + 1) / n
        m.h([F.p(*C(r0, a), e), F.p(*C(r1, a), e), F.p(*C(r1, b), e), F.p(*C(r0, b), e)], 'moul')
        m.h([F.p(*C(r0, a), 0), F.p(*C(r0, a), e), F.p(*C(r0, b), e), F.p(*C(r0, b), 0)], 'moul')
        m.h([F.p(*C(r1, a), e), F.p(*C(r1, a), 0), F.p(*C(r1, b), 0), F.p(*C(r1, b), e)], 'moul')
for i in range(7):  # rayons
    t = math.pi * i / 6
    u, v = -math.sin(t) * 0.07, math.cos(t) * 0.07
    p, q = C(0.4, t), C(1.95, t)
    m.h([F.p(p[0] - u, p[1] - v, 0.2), F.p(q[0] - u, q[1] - v, 0.2), F.p(q[0] + u, q[1] + v, 0.2), F.p(p[0] + u, p[1] + v, 0.2)], 'moul')
for i in range(6):  # lobes
    cx, cy = C(2.6, math.pi * (i + 0.5) / 6)
    for k in range(14):
        a, b = 2 * math.pi * k / 14, 2 * math.pi * (k + 1) / 14
        m.h([F.p(cx + r * math.cos(g), cy + r * math.sin(g), 0.18) for r, g in ((0.52, a), (0.68, a), (0.68, b), (0.52, b))], 'moul')
m.d(F, 8.65, 9.35, 14.7, 15.6, 0, 0.45, 'moul')
moulure(F, 0, 18, 10.0, 10.75, 0.6, 'touC')
for i in range(26):  # modillons de la corniche
    a = 0.3 + i * 17.4 / 25
    m.d(F, a - 0.14, a + 0.14, 15.5, 15.9, 0, 0.3, 'moul')
for s in (1, -1):  # côtés de la tour, au-dessus des bas-côtés
    E = BOUT(s, -9, 1.5, 9 * s)
    mur(E, 0, 10.5, 13.0, 15.9, 'briq', 'touS')
    if neuf('touS'):
        bandes(E, 0, 10.5, 13.2, 15.6)
    moulure(E, 0, 10.5, 15.9, 17.6, 0.7, 'touE', 0.35)
    mur(E, 0, 10.5, 17.6, 18.8, 'pierre', 'touP')
moulure(F, 0, 18, 15.9, 17.6, 0.8, 'touD', 0.5)
mur(F, 0, 18, 17.6, 18.8, 'pierre', 'touB')
W2 = QUAI(1.5, 9)
mur(W2, 0, 18, 13, 18.8, 'briq', 'touQ')
plat(-9, 1.5, -9, 9, 18.8)
q = croupe(-8.3, 1.1, -8.4, 8.4, 18.8, 27.0, (3.9, 3.3), 4.5, 'touT')
plat(*q, 27.0)
m.uboite(q[0] - 0.12, q[1] + 0.12, 26.95, 27.15, q[2] - 0.12, q[3] + 0.12, 'zinc')
for z in (-4.5, 4.5):
    m.uboite(-8.9, -8.0, 17.6, 20.1, z - 0.45, z + 0.45, 'moul')
m.barre((-3.2, 27, 0), (-3.2, 31.5, 0), 0.07, 'noir')
# édicule de l'horloge
E = RUE(-9.35, -2.6)
mur(E, 0, 5.2, 17.2, 24.3, 'moul', 'horR')
for r, e, mt in ((1.5, 0.1, 'moul'), (1.28, 0.16, 'horloge')):
    m.h([E.p(2.6 + r * math.cos(2 * math.pi * i / 28), 20.9 + r * math.sin(2 * math.pi * i / 28), e) for i in range(28)], mt)
for i in range(12):
    t = 2 * math.pi * i / 12
    c, s = math.cos(t), math.sin(t)
    m.h([E.p(2.6 + r * c - w * s, 20.9 + r * s + w * c, 0.18) for r, w in ((0.92, -0.05), (1.15, -0.05), (1.15, 0.05), (0.92, 0.05))], 'noir')
for t, l, w in ((-0.15, 0.72, 0.06), (-2.2, 1.0, 0.045)):
    c, s = math.cos(t), math.sin(t)
    m.h([E.p(2.6 + r * c - k * s, 20.9 + r * s + k * c, 0.2) for r, k in ((-0.2, -w), (l, -w), (l, w), (-0.2, w))], 'noir')
for a in (0.45, 4.75):
    m.d(E, a - 0.32, a + 0.32, 17.8, 23.6, 0, 0.16, 'moul')
    m.d(E, a - 0.4, a + 0.4, 23.3, 23.7, 0, 0.26, 'moul')
moulure(E, 0, 5.2, 23.9, 24.4, 0.35, 'horC', 0.25)
joue(E, 0, 17.6, 24.3, -5.5, 0, 1, 'moul', 'horS')
joue(E, 5.2, 17.6, 24.3, -5.5, 0, -1, 'moul', 'horS')
fronton_arc(E, 2.6, 5.5, 24.4, 1.75, -4.6, 0.12, 'hor', 8)

# ---------- Arrière du corps central, côté quai : cinq grandes baies, toit à croupes ----------
Q = QUAI(9, 14)
mur(Q, 0, 28, 0, 14.6, 'briq', 'arrQ')
soubassement(Q, 0, 28, 1.0, [(7 + i * 3.5, 2.7) for i in range(5)])
for a in (0.5, 5, 23, 27.5):
    m.d(Q, a - 0.5, a + 0.5, 1.2, 14.0, 0, 0.12, 'briq')
    bandes(Q, a - 0.52, a + 0.52, 1.3, 13.6)
for i in range(5):
    a = 7 + i * 3.5
    porte(Q, a, 2.2, 3.6)
    m.arc(Q, a, 5.9, 2.3, 4.2, 0.06, 'vitre', 0.35, 'moul')
    for k in (-0.4, 0.4):
        m.d(Q, a + k - 0.05, a + k + 0.05, 5.9, 10.9, 0.06, 0.16, 'chassis')
    for y in (7.4, 8.9, 10.1):
        m.d(Q, a - 1.15, a + 1.15, y - 0.05, y + 0.05, 0.06, 0.16, 'chassis')
for a in (2.75, 25.25):
    fen(Q, a, 1.45, 1.5, 2.3, 0.25)
    fen(Q, a, 6.0, 1.5, 2.6, 0.25)
    fen(Q, a, 10, 1.5, 2.2, 0.25)
for y in (4.7, 5.3, 12.8):
    m.d(Q, 0, 28, y, y + 0.28, 0, 0.16, 'moul')
moulure(Q, 0, 28, 14.1, 14.8, 0.5, 'arrC', 0.3)
for s in (1, -1):
    mur(BOUT(s, 1.5, 9, 14 * s), 0, 7.5, 13.2, 14.8, 'briq', 'arrS')
mur(RUE(1.5, -14), 0, 28, 13.2, 14.8, 'briq', 'arrD')
croupe(1.5, 9.2, -14.2, 14.2, 14.8, 18.2, 3.8, 3.6, 'arrT')

atlas('tournai', [m], 2048, dist=1.6, ext=0.9)
