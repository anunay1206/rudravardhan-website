"""Draws the product illustrations in assets/img (plain SVG)."""
import math, random, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / "assets/img"
def svg(body, defs=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs>{defs}</defs>{body}</svg>'
def grad(i, a, b, x2=1, y2=0):
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
def g(x, y, r, s, inner): return f'<g transform="translate({x} {y}) rotate({r}) scale({s})">{inner}</g>'
LEAF = '<path d="M0 0C34-26 42-78 0-128C-42-78-34-26 0 0Z" fill="url(#lf)"/><path d="M0 8V-112" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" fill="none"/><path d="M0-30l18-16M0-58l20-18M0-30l-18-16M0-58l-20-18" stroke="#fff" stroke-opacity=".3" stroke-width="1.8"/>'
LF = grad("lf", "#7fb52a", "#12602b", 1, 1)
SH = '<ellipse cx="200" cy="338" rx="140" ry="13" fill="#0b2a63" opacity=".07"/>'
def elaichi():
    pod = '<path d="M0-62C30-44 32 34 0 62C-32 34-30-44 0-62Z" fill="url(#p)"/><path d="M-9-50C-21-20-20 24-7 52M0-58V58M9-50C21-20 20 24 7 52" stroke="#3f6b1d" stroke-opacity=".45" stroke-width="2.4" fill="none"/><path d="M0-60q3-12 9-15" stroke="#6b7a35" stroke-width="5" fill="none" stroke-linecap="round"/>'
    b = SH + g(120,180,-48,1.15,LEAF) + g(285,185,42,1.2,LEAF) + g(200,150,0,1,LEAF)
    for x,y,r,s in [(150,205,-28,1),(255,200,24,1),(204,190,4,1.12),(105,268,-62,1),(300,268,58,1),(165,275,-18,1.15),(240,278,20,1.12),(200,300,86,1),(120,312,78,.85),(290,315,-74,.85)]: b += g(x,y,r,s,pod)
    return svg(b, LF + grad("p","#b9d468","#6c9a34"))
def mirch():
    c = '<path d="M0 0C56-20 132 8 180 84C122 78 48 70 4 36C-10 26-12 8 0 0Z" fill="url(#c)"/><path d="M14 8C60 0 108 16 146 50" stroke="#fff" stroke-opacity=".38" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-9 4C2-8 20-6 24 2C14 12 12 26 10 36C-4 34-16 20-9 4Z" fill="#3b7d23"/><path d="M-6 12C-26 8-36-6-40-22" stroke="#3b7d23" stroke-width="8" fill="none" stroke-linecap="round"/>'
    b = SH
    for x,y,r,s in [(190,70,52,1),(120,110,30,1.1),(80,175,10,1.2),(70,255,-10,1.2)]: b += g(x,y,r,s,c)
    return svg(b, grad("c","#e23a26","#9c1414",1,1))
def haldi():
    b = SH
    def rh(x,y,r,s):
        rings = ''.join(f'<path d="M{i}-22q9 22 0 44" stroke="#7d4a12" stroke-opacity=".5" stroke-width="2.5" fill="none"/>' for i in range(-62,80,22))
        return g(x,y,r,s,f'<g fill="none" stroke-linecap="round"><path d="M-10 0L-44 62M34 0L60-58" stroke="#b87420" stroke-width="34"/><path d="M-80 0Q0-14 92 2" stroke="url(#r)" stroke-width="54"/></g>{rings}')
    b += rh(165,150,-18,1.05) + rh(245,215,24,1)
    b += '<path d="M60 336C92 262 134 244 186 244C236 244 284 268 318 336Z" fill="url(#m)"/><path d="M98 310q40-44 88-46" stroke="#fff" stroke-opacity=".35" stroke-width="6" fill="none" stroke-linecap="round"/>'
    for x,y,r in [(300,300,-14),(332,322,10)]: b += g(x,y,r,1,'<ellipse rx="32" ry="26" fill="#a8671a"/><ellipse rx="27" ry="21" fill="#f39a1c"/><ellipse rx="17" ry="12" fill="#f8b545"/>')
    return svg(b, '<linearGradient id="r" gradientUnits="userSpaceOnUse" x1="0" y1="-27" x2="0" y2="27"><stop offset="0" stop-color="#dc9a3c"/><stop offset="1" stop-color="#a9661a"/></linearGradient>' + grad("m","#f6bd2c","#dd8f0c",0,1))
def dhania():
    rnd = random.Random(4); b = SH
    sprig = '<path d="M0 0V-120" stroke="#3b7d23" stroke-width="5"/>' + ''.join(f'<path transform="translate({x} {y}) rotate({r}) scale({s})" d="M0 0C-30-8-38-36-24-44C-20-60-6-58 0-50C6-58 20-60 24-44C38-36 30-8 0 0Z" fill="url(#lf)"/>' for x,y,r,s in [(0,-50,-64,.9),(0,-50,64,.9),(0,-84,-40,.95),(0,-84,40,.95),(0,-112,0,1.1)])
    b += g(150,235,-24,1.15,sprig) + g(255,235,22,1.2,sprig) + g(203,225,0,1.25,sprig)
    for row,(n,y,w) in enumerate([(7,236,170),(9,262,220),(11,288,256),(12,314,284)]):
        for i in range(n):
            x = 200 - w/2 + w*i/(n-1) + rnd.uniform(-4,4); r = rnd.uniform(14,17)
            b += g(round(x,1), round(y+rnd.uniform(-4,4),1), round(rnd.uniform(-40,40)), 1, f'<circle r="{r:.1f}" fill="url(#s)"/><path d="M-6-{r-3:.1f}Q-11 0-6 {r-3:.1f}M0-{r:.1f}V{r:.1f}M6-{r-3:.1f}Q11 0 6 {r-3:.1f}" stroke="#7c5c22" stroke-opacity=".5" stroke-width="1.6" fill="none"/>')
    return svg(b, LF + grad("s","#dcbc74","#a98339",1,1))
for f in (elaichi, mirch, haldi, dhania): (OUT/f"{f.__name__}.svg").write_text(f(), encoding="utf-8")

sprig = "".join(f'<path transform="translate({x} {y}) rotate({r}) scale({k})" d="M0 0C34-26 42-78 0-128C-42-78-34-26 0 0Z"/>' for x,y,r,k in [(200,205,12,1.35),(165,255,-58,1.1),(232,250,62,1.15),(150,330,-74,.95),(214,325,66,1)])
(OUT/"sprig.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><g fill="#e4efd8">{sprig}</g><path d="M200 60C196 200 190 300 150 400" stroke="#e4efd8" stroke-width="7" fill="none"/></svg>', encoding="utf-8")
