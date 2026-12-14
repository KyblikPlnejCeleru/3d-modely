# 3D modely — brána & low-poly props

Dvě interaktivní 3D scény běžící v prohlížeči. Modely jsou postavené v **Blenderu 5.2**,
vyexportované do **glTF (`.glb`)** a zobrazené přes **Three.js**. Bez CDN, bez externích
textur — celý web funguje offline po otevření `index.html`.

| # | Scéna | Obsah |
|---|-------|-------|
| 01 | [Brána](brana.html) | dřevěná dvoukřídlá brána s obloukem, 79 samostatných dílů, 31 776 trojúhelníků |
| 02 | [Low-poly props](props.html) | pětice low-poly objektů, šedý blockout |

![Render brány](assets/brana-render.jpg)

## Spuštění

```bash
npm install
npm run build
npm run serve
```

a navštiv <http://localhost:5173>. Nebo otevři `index.html` přímo v prohlížeči
(GLB se načítá z `assets/`, takže některé prohlížeče mohou vyžadovat server).

## Brána — co umí

- **Orbit** — tažení myší, kolečko = zoom, pravé tlačítko = posun
- **Výběr dílu** — klikni na jakýkoli díl ve scéně nebo na jeho jméno v panelu;
  vybraný díl se zvýrazní a zobrazí se jeho rozměry a materiál
- **Otevřít křídla** — animované otevření obou křídel kolem pantů
- **Skrýt střechu** — vypne štít, krokve, hřeben a okapnice
- **Rozložit** — exploded view všech 79 dílů
- **Stáhnout .glb / .blend** — model pro Three.js, nebo celá scéna pro Blender

## Low-poly props — co umí

- orbit, zoom, posun, auto-rotace
- **Stáhnout .glb** — export všech pěti objektů do jednoho GLB (Blender, Unity, …)

## Struktura

```
index.html          rozcestník obou scén
brana.html          prohlížeč brány
props.html          prohlížeč low-poly props
brana.blend         zdrojová scéna pro Blender 5.2 (Cycles, 91 objektů)
assets/brana.glb    brána pro web — 79 uzlů, 2048² pečený atlas
assets/cover-*.jpg  náhledy pro rozcestník
assets/brana-render.jpg  Cycles render brány pro README
src/main.js         scéna low-poly props (procedurální geometrie)
src/brana.js        scéna brány (načtení GLB, výběr dílů, animace)
app.js              zbuildovaný bundle props (esbuild)
brana.js            zbuildovaný bundle brány (esbuild)
server.mjs          minimální statický server
tools/              pomocné skripty (inspekce GLB, analýza screenshotů)
```

## Brána v Blenderu

`brana.blend` obsahuje kompletní render scénu: kameru, tři plošná světla, zem,
Cycles (160 spp, OIDN, AgX) a 79 meshů brány rozdělených do kolekcí (plus 6 objektů
okolí, světla a kameru; celkem 91 objektů):

| kolekce | obsah |
|---|---|
| `01_Konstrukce` | sloupky, patky, hlavice, kamenný práh, horní trám, konzoly |
| `02_Oblouk` | 13 klenebních bloků + klenák, imposty, kované hřeby |
| `03_Kridlo_L` / `03_Kridlo_R` | 10 prken, stojky, příčle, vzpěra, panty, hřeby |
| `04_Kovani` | klepadlo, zámek, klíčová dírka, závora |
| `05_Strecha_Stit` | štítové desky, krokve, hřeben, okapnice (lze vypnout) |
| `06_Prostredi` | zem, schod, zídky (volitelné) |

Rozměry: světlost **2,60 × 3,25 m**, šířka **3,56 m** (se střechou 4,3 m), výška **4,74 m**.

V `.blend` jsou dva textové bloky:

- `00_CTI_ME` — rychlý popis scény a úprav
- `01_generator.py` — celý parametrický generátor (spouštěj jen v novém prázdném blendu,
  na začátku maže scénu)

Render: `Render > Render Image` (F12). Výstup `//render/brana_`.

## Vývoj

```bash
npm run build        # oba bundly
npm run build:brana  # jen brána
npm run build:props  # jen props
npm run dev          # watch brány
```

GLB se generuje z `brana.blend` skriptem v Blenderu (pečení atlasu + export).
Pro kontrolu exportu slouží `node tools/inspect-glb.mjs`, pro analýzu screenshotů
`node tools/analyze-shot.mjs <soubor.png>`.

## Nasazení

Statický web — stačí obsah repozitáře naservírovat z kořene. Na GitHub Pages:
**Settings → Pages → Deploy from a branch → `main` / `/ (root)`**.
