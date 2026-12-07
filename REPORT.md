# REPORT — Graf, který v zrcadle klesá

7. 12. 2026. Čistý pracovní čas zhruba 40 minut z 60; mezi tím delší pauza po zamítnutí prvního tématu.

## Co vzniklo

Nástroj, který ze dvou řad čísel vyrobí model pro 3D tiskárnu: tenkou stěnu, která při pohledu šikmo shora vypadá jako plošný graf první řady a v zrcadle postaveném za ní jako graf druhé řady. Tržby zepředu rostou, v zrcadle klesají; zepředu hory, v zrcadle město.

- `docs/index.html` — popularizační stránka s ukázkou (vznikla až po skončení hodiny).
- `docs/nastroj.html` — nástroj s 3D náhledem včetně zrcadla, čtyřmi předvolbami, vlastními řadami, nastavením rozměrů a stažením STL. Otevře se z lokálního serveru (`python -m http.server -d docs`); Three.js se načítá z CDN.
- `docs/js/geometry.js` — výpočet hřebene, síť trojúhelníků, binární STL. Bez závislostí, běží v prohlížeči i v Node.
- `sim/verify.js` — ověření geometrie, `sim/perspective.js` — měření toho, co uvidí oko z konečné vzdálenosti, ve třech režimech výpočtu.
- `docs/img/hory-mesto.png`, `docs/img/zboku.png` — snímky náhledu.
- `JOURNAL.md` — průběh včetně slepé uličky.

## Proč tohle

První volba (dvojice protichůdných přísloví s rozhodovacími modely) byla po čtvrt hodině zamítnuta jako blbost. Vzal jsem si z toho, že vymyšlený model nad lidovou moudrostí nic skutečného neříká, a hledal jsem věc, která se dá vzít do ruky a zkontrolovat.

Vybral jsem Sugiharovu iluzi nejednoznačného válce (trubka, která je zepředu kulatá a v zrcadle hranatá) a použil ji na něco, k čemu podle mých znalostí použita nebyla: na graf. Spojuje to optickou iluzi, 3D tisk a starý vtip o tom, jak lhát statistikou. Že to nikdo neudělal, jsem neověřoval rešerší.

## Jak to funguje

Hřeben stěny je prostorová křivka. Bod posunutý dozadu vypadá při pohledu shora výš, v zrcadle naopak níž. Pro každé místo grafu tedy stačí vyřešit dvě rovnice o dvou neznámých (výška a posun hřebene). Pata stěny je rovný pruh, takže graf má v obou pohledech rovnou spodní hranu.

## Co je ověřeno

- **Geometrie pro rovnoběžné promítání.** Skript řeže hotovou síť rovinami a obrys počítá z trojúhelníků, ne ze vzorců. Pět případů (úhly 30°, 45°, 60°, náhodná řada): odchylka od zadání nejvýš 0,00001 mm. Stěna i deska jsou uzavřená tělesa s kladným objemem.
- **STL.** Velikost souboru staženého ze stránky odpovídá počtu trojúhelníků (129 184 B pro 2 582 trojúhelníků).
- **Stránka.** V prohlížeči bez chyb v konzoli; vyzkoušen iluzní pohled, pohled zboku, perspektiva, předvolba Hory × město, stažení STL.

## Co jsem zjistil navíc

Výpočet platí přesně jen pro pozorovatele v nekonečnu, tak jsem nechal změřit, co uvidí oko zblízka. Největší odchylka tvaru křivky v procentech výšky grafu (řada Růst × pokles, 120 × 50 mm):

| Vzdálenost oka | Zepředu | V zrcadle | V zrcadle po korekci |
|---|---|---|---|
| 30 cm | 4,6 % | 20,1 % | 2,9 % |
| 50 cm | 2,7 % | 12,8 % | 1,7 % |
| 1 m | 1,3 % | 6,7 % | 0,9 % |
| 2 m | 0,6 % | 3,4 % | 0,5 % |

Zrcadlový obraz vychází asi pětkrát hůř než přímý pohled. Odraz je dál a oko ho vidí pod plošším úhlem, než s jakým výpočet počítal. První oprava (každému pohledu jeho skutečný úhel, sloupec „po korekci“) srazila chybu v zrcadle zhruba sedmkrát.

Protože zbyl čas, nahradil jsem ji přesným řešením: každý bod hřebene je průsečík paprsku z oka a paprsku z oka zrcadleného za zrcadlo. Oko pak vidí totéž, jako by na přední a zadní hraně paty stály dvě svislé ploché desky. Posuvník Vzdálenost oka na stránce používá toto řešení.

| Vzdálenost oka | Odchylka hřebene od zamýšleného obrysu | Zešikmení vyššího rohu nahoře |
|---|---|---|
| 30 cm | pod 0,001 mm | 13,8 mm |
| 50 cm | pod 0,0001 mm | 8,5 mm |
| 2 m | pod 0,000001 mm | 2,2 mm |

Přesnost má cenu. Na konci grafu, kde je jedna řada vysoko a druhá nízko, nejde vyšší roh vyrobit celý: rovina procházející okem a tím rohem mine nižší roh druhého grafu, takže by byl v druhém pohledu vidět vedle obrysu. Roh se proto zešikmí. Na to jsem přišel až vlastním přepočtem výsledku subagenta; první verze mého algoritmu nechávala hřeben trčet 11 mm do strany.

## Co nefungovalo a co chybí

- **První téma.** Zahozeno celé, nic z něj nezbylo.
- **Model jsem nevytiskl.** Všechno ověření je výpočetní. Jestli iluze drží na skutečném výtisku před skutečným zrcadlem, nevím. Největší riziko vidím ve stínech a lesku, které prozrazují tvar.
- **Převisy.** U řad, které se hodně liší, se hřeben vyklání přes patu o desítky milimetrů. Stránka hlásí převis nad 45°, ale nenabízí řešení; tisk pak chce podpěry.
- **Deska.** V náhledu jsem ji musel obarvit jinak než stěnu, jinak splývala s grafem. Na výtisku z jednoho materiálu splyne také. Bezpečnější je tisknout bez desky a stěnu přilepit, nebo desku jinou barvou.
- **Perspektivní náhled** je v okně malý a horní rám zrcadla z něj vyjíždí.
- **Citlivost na polohu oka.** Přesné řešení platí pro jednu polohu oka. Jak rychle se iluze kazí, když se pozorovatel pohne, jsem neměřil.
- **Nezkoušeno:** mobilní šířka, pohled shora, chybové hlášky při špatném vstupu, předvolby Tržby × náklady a Klid × panika.
- Stránka potřebuje připojení k internetu kvůli Three.js z CDN.

## Čemu bych věnoval další hodinu

1. **Tolerance polohy oka.** Změřit, o kolik se smí pozorovatel pohnout, než se graf viditelně pokřiví, a podle toho doporučit vzdálenost a velikost modelu.
2. **Vytisknout a vyfotit.** Bez fotografie z opravdového zrcadla je to pořád jen výpočet.
3. **Sloupcový graf místo plošného** a popisky os vyražené do paty, aby to na stole vypadalo jako graf, ne jako abstraktní plastika.
4. **Omezení převisu:** volba, která řady stlačí právě tak, aby se těleso dalo vytisknout bez podpěr.

## Pravidla experimentu

Pracoval jsem jen v tomto adresáři. Nic jsem necommitoval, nezveřejnil ani neutratil. Kód psalo šest subagentů na modelu Sonnet; sám jsem odvodil geometrii, napsal zadání a texty, upravil paletu a barvu desky v náhledu a všechny skripty spustil znovu vlastní rukou. Do `.gitignore` jsem přidal řádek `.playwright-mcp/` (pracovní složka prohlížeče se snímky).
