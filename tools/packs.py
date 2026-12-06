"""Renders concept pouch images with headless Edge. Run only when the pack design changes."""
import glob, pathlib, subprocess, tempfile
from PIL import Image
IMG = pathlib.Path(__file__).resolve().parent.parent / "assets/img"
EDGE = glob.glob(r"C:\Program Files*\Microsoft\Edge\Application\msedge.exe")[0]
PACKS = [("elaichi", "Elaichi", "इलायची", "#3f7d20", "Net weight: 10 g"), ("haldi", "Haldi", "हल्दी", "#c27a05", ""), ("mirch", "Lal Mirch", "लाल मिर्च", "#a81d17", ""), ("dhania", "Dhania", "धनिया", "#7a6a1c", "")]
X = {"elaichi": (-300, 100, 1400), "haldi": (-170, 270, 1140), "mirch": (60, 560, 680), "dhania": (60, 560, 680)}  # photo x, y, size
BODY = "M112 60 H688 C684 250 700 520 712 880 C716 930 690 948 640 950 C480 960 320 960 160 950 C110 948 84 930 88 880 C100 520 116 250 112 60Z"
for k, en, hi, col, net in PACKS:
    teeth = "".join(f"L{112+x} {60 if i%2 else 52}" for i, x in enumerate(range(0, 577, 12)))
    html = f'''<meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Alegreya:wght@700&family=Dancing+Script:wght@600&family=Mukta:wght@500;700&display=block" rel="stylesheet"><style>body{{margin:0;background:transparent}}text{{text-anchor:middle}}</style>
<svg width="800" height="1000" viewBox="0 0 800 1000" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="lo"><rect y="650" width="800" height="350"/></clipPath><clipPath id="b"><path d="{BODY}"/></clipPath>
<linearGradient id="s"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".07" stop-color="#000" stop-opacity=".05"/><stop offset=".13" stop-color="#fff" stop-opacity=".5"/><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset=".87" stop-color="#fff" stop-opacity=".28"/><stop offset=".93" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient>
<linearGradient id="v" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".12"/><stop offset=".12" stop-color="#000" stop-opacity="0"/><stop offset=".86" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient><filter id="bl"><feGaussianBlur stdDeviation="14"/></filter></defs>
<ellipse cx="400" cy="950" rx="315" ry="24" fill="#10240f" opacity=".3" filter="url(#bl)"/>
<path d="M112 62 {teeth} L688 62Z" fill="{col}"/>
<g clip-path="url(#b)"><rect width="800" height="1000" fill="#fdfdf9"/><rect y="52" width="800" height="62" fill="{col}"/><g stroke="#fff" stroke-opacity=".3" stroke-width="2">{"".join(f'<path d="M0 {y}H800"/>' for y in range(66,112,8))}</g>
<g transform="translate(400 124) scale(.8)"><path d="M0 46C-26 34-34 8-28-10C-8-6 2 16 0 46Z" fill="#5c9a14"/><path d="M0 46C26 34 34 8 28-10C8-6-2 16 0 46Z" fill="#0f4d24"/></g>
<text x="400" y="262" font-family="Alegreya" font-weight="700" font-size="138" fill="#0f4d24">Manoj</text><text x="400" y="316" font-family="Mukta" font-weight="700" font-size="44" fill="#0b2a63">मनोज</text><text x="400" y="355" font-family="Mukta" font-weight="700" font-size="25" fill="#467a0c">Shuddhta Ki Pehchaan | शुद्धता की पहचान</text>
<path d="M190 372H610" stroke="#5c9a14" stroke-width="3"/>
<image href="{(IMG/'logo.png').as_uri()}" x="152" y="392" width="118"/>
<g style="font-family:Mukta"><text x="290" y="410" style="text-anchor:start" font-weight="500" font-size="20" fill="#1c2a22">Manufactured &amp; Distributed by</text><text x="290" y="437" style="text-anchor:start" font-weight="700" font-size="23" fill="#0f4d24">Rudravardhan Naturals</text><text x="290" y="463" style="text-anchor:start" font-weight="700" font-size="23" fill="#0b2a63">Private Limited</text></g>
<g clip-path="url(#lo)"><image href="{(IMG/f'photo-{k}.jpg').as_uri()}" x="{X[k][0]}" y="{X[k][1]}" width="{X[k][2]}" height="{X[k][2]}" preserveAspectRatio="xMidYMin slice"/></g>
<path d="M0 496C180 560 420 540 800 500V700C560 650 260 742 0 690Z" fill="{col}"/><path d="M0 690C260 742 560 650 800 700V714C560 664 260 756 0 704Z" fill="#fff"/><path d="M0 704C260 756 560 664 800 714V726C560 676 260 768 0 716Z" fill="#0b2a63"/>
<text x="400" y="612" font-family="Alegreya" font-weight="700" font-size="76" fill="#fff">{en}</text><text x="400" y="670" font-family="Mukta" font-weight="700" font-size="46" fill="#fff">{hi}</text>
<rect x="250" y="880" width="300" height="{'64' if net else '38'}" rx="8" fill="#fff" opacity=".94"/>{f'<text x="400" y="907" font-family="Mukta" font-weight="700" font-size="25" fill="#1c2a22">{net}</text>' if net else ''}<text x="400" y="{'934' if net else '907'}" font-family="Mukta" font-weight="500" font-size="21" fill="#1c2a22">Concept packaging</text>
<rect width="800" height="1000" fill="url(#s)"/><rect width="800" height="1000" fill="url(#v)"/><path d="M0 124C260 136 540 136 800 124" stroke="#000" stroke-opacity=".14" stroke-width="4" fill="none"/></g><circle cx="400" cy="90" r="13" fill="#e9f2dd"/></svg>'''
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        d = pathlib.Path(d); (d/"p.html").write_text(html, encoding="utf-8"); out = d/"p.png"
        subprocess.run([EDGE, "--headless=new", "--disable-gpu", f"--user-data-dir={d/'u'}", "--allow-file-access-from-files", "--hide-scrollbars", "--window-size=800,1000", "--default-background-color=00000000", "--virtual-time-budget=9000", f"--screenshot={out}", (d/"p.html").as_uri()], check=True, capture_output=True, timeout=90)
        Image.open(out).convert("RGBA").crop((0, 0, 800, 1000)).save(IMG/f"pack-{k}.webp", quality=86)
        im = Image.open(IMG/f"pack-{k}.webp").convert("RGBA"); im = im.resize((488, 610)); og = Image.new("RGB", (1200, 630), "#f5f9ef"); og.paste(im, (356, 10), im); og.save(IMG/f"og-{k}.jpg", quality=85); th = Image.open(IMG/f"pack-{k}.webp").convert("RGBA"); th.thumbnail((200, 250)); tb = Image.new("RGB", th.size, "white"); tb.paste(th, (0, 0), th); tb.save(IMG/f"thumb-{k}.jpg", quality=85)
        print(k)
