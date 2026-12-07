# JOURNAL

Start: 7. 12. 2026, 14:35. Konec: 15:35.

## 14:35 — čtení zadání

Přečteno `KICKOFF.md`, `ABOUT_ME.md`, seznam 46 hotových experimentů v `../../aixp.github.io/_experiments` a poznámka z minulých sezení o vkusu zadavatele.

Hotové experimenty jsou z velké části osmibity, hry s pravděpodobností, čeština a hodiny. Chci něco mimo tyto okruhy.

## 14:38 — první výběr: Přísloví proti přísloví (zamítnuto)

Zvažované směry: text, který je zároveň programem pro Z80 (osmibitů je už moc); literární hodiny z české klasiky (riziko, že hodina padne na korpus); generátor Sugiharových „nemožných válců“ (existují); tichá pošta nad slovníkem (překryv s hotovými).

Vybral jsem dvojice protichůdných přísloví (vrabec v hrsti × odvážnému štěstí přeje) s malým rozhodovacím modelem, který najde hranici platnosti. Sonda z ruky dávala konkrétní čísla (práh 1/12 u holuba, 1/e u kuchařů, w = 0,5 u vězňova dilematu).

**14:50 — zadavatel práci přerušil: „To je blbost. Zkus něco jiného.“** Nic z toho nevzniklo, žádný soubor. Můj výklad: stylizované modely nad příslovími nejsou nic skutečného; čísla z nich jsou dána tím, jak si model postavím.

## 14:52 — druhý výběr: graf, který v zrcadle klesá

Chci věc, která skutečně něco dělá a dá se vzít do ruky. Kokichi Sugihara ukázal, že hrana tělesa může ze dvou protilehlých pohledů vypadat jako dvě různé křivky (kruh, který je v zrcadle čtverec). Stejný princip jde použít na dvě datové řady: hřeben tenké stěny je prostorová křivka, která při pohledu šikmo shora zepředu kreslí řadu A a zezadu (v zrcadle) řadu B.

Výsledek: plošný graf vytištěný na 3D tiskárně, který zepředu roste a v zrcadle za ním klesá. Stránka vezme dvě řady čísel, ukáže těleso i jeho zrcadlový obraz a vydá STL.

Proč: tisknutelný model, ověřitelná geometrie, spojení statistiky („jak lhát grafem“) s optickou iluzí. Generátory nejednoznačných válců pro uzavřené tvary existují; použití na grafy s rovnou základnou v obou pohledech jsem nikde neviděl (neověřeno rešerší, na tu není čas).

### Geometrie (odvozeno z ruky)

Pozorovatel se dívá ze strany −y pod úhlem θ dolů; zrcadlo stojí za tělesem. Zdánlivá výška bodu zepředu je u_f = z·cos θ + y·sin θ, zezadu u_b = z·cos θ − (y − Y0)·sin θ, kde Y0 je šířka paty stěny. Z požadavku u_f = f(x), u_b = g(x):

- z = (f + g − Y0·sin θ) / (2·cos θ)
- y = (f − g + Y0·sin θ) / (2·sin θ)

Průřez tělesa v každém x je trojúhelník (0,0), (Y0,0), hřeben. Díky tomu je spodní okraj grafu v obou pohledech rovná čára. Podmínka, aby hřeben byl v obou pohledech nejvyšší: f, g ≥ Y0·sin θ.

Kritérium zahození: pokud numerická projekce sítě z obou směrů nedá f a g s chybou pod 0,1 mm, nebo síť nebude uzavřená, téma padá.

Poznámka k času: časy 14:52 a 14:57 v nadpisech jsou odhad. Přerušení zadavatelem trvalo déle, než jsem předpokládal; hodiny po obnovení práce ukazovaly 16:25. Do přerušení jsem spotřeboval asi 15 minut, takže zbývajících 45 minut počítám od zhruba 16:18 a končím kolem 17:00.

## 14:57 — rozdělení práce

Dva subagenti (`fast-worker`, Sonnet): (1) modul geometrie + STL + ověřovací skript, (2) stránka s 3D náhledem a zrcadlem. Rozhraní modulu jsem předepsal oběma, aby mohli pracovat souběžně.

## 16:25 — geometrie ověřena

Subagent dodal `docs/js/geometry.js` a `sim/verify.js`; skript jsem spustil sám, prošel (kód 0). Pět případů včetně úhlů 30° a 60° a náhodné řady:

- Siluetu počítá skript přímo z trojúhelníků sítě řezem rovinou x = konst, nikoli ze vzorců hřebene. Odchylka od zadaných řad je v obou pohledech nejvýš 0,00001 mm.
- Stěna i deska jsou uzavřené skořepiny s kladným objemem.
- Pro řadu 1 2 3 5 8 13 proti 13 8 5 3 2 1 (120 × 59 × 41 mm) se hřeben předklání 24 mm před patu a zaklání 32 mm za ni. To je velký převis; pro tisk to bude chtít podpěry nebo menší rozdíl řad. Stránka na to má upozornit.

Kritérium zahození nenastalo.

## 16:27 — stránka od subagenta, první pohled

Subagent dodal `docs/index.html`, `docs/css/style.css`, `docs/js/app.js` (Three.js z CDN, ortografická kamera, odraz jako zrcadlená kopie sítě ořezaná stencilem na plochu zrcadla). Otevřel jsem ji v prohlížeči: vpředu graf roste, v zrcadle klesá, konzole bez chyb.

Co jsem opravil sám:

- **Deska splývala se stěnou.** Stejná barva způsobila, že spodní okraj grafu vypadal zvlněný. Stěnu a desku teď náhled kreslí zvlášť (deska šedá). Pro tisk z toho plyne: desku jinou barvou, nebo bez desky.
- **Paleta.** Krémové pozadí, které jsem do zadání napsal ze zvyku, jsem vyměnil za chladnou šedou; k zrcadlu a sklu sedí líp. Na to upozornil design hook, nález byl oprávněný. Druhý nález hooku (těsné odsazení u kontejneru náhledu) se týkal textu v `<noscript>`; dostal odsazení.
- **Texty** (perex, princip se vzorci, návod k tisku, poznámky s tím, co ověřeno je a co ne).

## 16:30 — zkouška ovládání

- Pohled zboku ukazuje skutečný tvar: průřez do V, hřeben se na jednom konci předklání a na druhém zaklání.
- Předvolba „Hory × město“ (24 hodnot) se přepočítá, statistiky sedí (2 582 trojúhelníků, převis 22°).
- Tlačítko Stáhnout STL vydá soubor o 129 184 bajtech = 84 + 50 × 2 582, tedy správně velký binární STL.
- Nezkoušel jsem: mobilní šířku, pohled shora, chybové hlášky při špatném vstupu.

## 16:32 — pokračování: kolik iluze ztratí skutečné oko?

Stránka přiznává, že výpočet platí pro rovnoběžné promítání. Místo přiznání chci číslo. Zadal jsem subagentovi skript `sim/perspective.js`: středové promítání z 30 cm, 50 cm, 1 m a 2 m, odchylka tvaru křivky od zamýšleného grafu po vyrovnání měřítka.

## 16:31 — výsledek měření perspektivy

Skript jsem spustil i sám, čísla souhlasí s hlášením subagenta. Řada „Růst × pokles“, výchozí rozměry, největší odchylka tvaru křivky v procentech výšky grafu:

| Vzdálenost oka | Zepředu | V zrcadle |
|---|---|---|
| 30 cm | 4,6 % | 19,5 % |
| 50 cm | 2,7 % | 12,4 % |
| 1 m | 1,3 % | 6,5 % |
| 2 m | 0,6 % | 3,3 % |

Kontrola: pro oko v 10 km vyjde odchylka pod 0,001 mm, skript tedy měří to, co má. Spodní hrana grafu zůstává přímkou při každé vzdálenosti.

Nález, který jsem nečekal: zrcadlo je asi pětkrát horší než pohled zepředu. Příčina: odraz je o dvojnásobek vzdálenosti k zrcadlu dál, oko je ve stejné výšce, takže se na odraz dívá pod plošším úhlem, než s jakým geometrie počítá. Z půl metru je to 12 % výšky, tedy 6 mm na padesátimilimetrovém grafu. To by na vytištěném modelu bylo vidět.

## 16:32 — změna plánu: korekce úhlu místo pouhého přiznání

Úplné řešení pro středové promítání jsem si rozmyslel (hřeben jako průsečík paprsku z oka a paprsku ze zrcadleného oka, oba v rovině procházející spojnicí obou očí), ale na jeho bezpečné naprogramování a ověření zbývající čas nestačí. Jde do reportu jako práce na další hodinu.

Levnější oprava prvního řádu: soustava dvou rovnic zůstane, jen každý pohled dostane svůj skutečný úhel (zepředu úhel k přední patě, v zrcadle úhel zrcadleného oka k zadní patě). Zadáno subagentovi spolu s posuvníkem „Vzdálenost oka“ a druhou tabulkou měření „s korekcí“. Kritérium: pokud korekce nesrazí chybu v zrcadle aspoň na polovinu, vracím ji zpět.

## 16:34 — korekce úhlu funguje

Skript jsem spustil sám. Sjednocením polohy zrcadla (teď 25 mm za nejzazším bodem tělesa včetně desky) se čísla „bez korekce“ mírně posunula: zrcadlo z 50 cm 12,8 % místo 12,4 %.

| Vzdálenost oka | Zepředu bez / s korekcí | V zrcadle bez / s korekcí |
|---|---|---|
| 30 cm | 4,6 % / 5,5 % | 20,1 % / 2,9 % |
| 50 cm | 2,7 % / 3,0 % | 12,8 % / 1,7 % |
| 1 m | 1,3 % / 1,4 % | 6,7 % / 0,9 % |
| 2 m | 0,6 % / 0,6 % | 3,4 % / 0,5 % |

Kritérium (aspoň polovina) splněno s velkou rezervou: chyba v zrcadle klesla zhruba sedmkrát. Pohled zepředu se nepatrně zhoršil; neřešil jsem proč. Zbývající chyba kolem 3 % z půl metru je sbíhání svislic, které oprava úhlu z principu nezachytí.

`sim/verify.js` dál prochází (výchozí nastavení je nekonečno, geometrie se pro ně nezměnila). V prohlížeči: posuvník Vzdálenost oka funguje, se zapnutou Perspektivou se kamera postaví do oka; graf zepředu roste, v zrcadle klesá, boční hrany jsou šikmé (to je ono sbíhání). Výřez je v tomto režimu malý a posazený nahoře; nechávám.

## 16:35 — report (první verze)

Texty na stránce doplněny o naměřená čísla. Píšu `REPORT.md`. Nic jsem necommitoval ani nezveřejnil.

## 16:36 — zbývá čas: přesné řešení pro oko zblízka

Report byl hotový, ale do konce zbývalo asi dvacet minut. Zkusil jsem tedy to, co jsem v něm odkládal na další hodinu. Zadání subagentovi: hřeben jako průsečík paprsku z oka a paprsku z oka zrcadleného za zrcadlo; cílem je, aby oko vidělo totéž, jako by na přední a zadní hraně paty stály svislé ploché desky. Kritérium zapojení do stránky: odchylka pod 0,05 mm při všech vzdálenostech.

## 16:38 — moje chyba v zadání, nalezená vlastním přepočtem

Subagent hlásil odchylku hřebene 0,0015 mm, ale také „přesah do stran“ 10,9 mm z 50 cm. Přepočítal jsem průmět jednotlivých bodů sám: na konci grafu, kde je jedna řada nízko a druhá vysoko, promítal se hřeben v pohledu zepředu 10,9 mm vedle obrysu. Chyba byla v mém algoritmu: pro krajní roviny jsem předepsal oříznutí výšky cíle, čímž cíl přestal ležet v rovině, ve které se průsečík počítá.

Za tím je skutečné omezení, ne jen chyba: rovina, která prochází okem a vysokým rohem jednoho grafu, mine nízký roh druhého grafu nad ním. Cokoli v ní postavím, bude v druhém pohledu vidět vedle grafu. Vysoký roh tedy celý vyrobit nejde.

Oprava (další subagent): krajní roviny vyřadit, hřeben ukončit rovinou procházející nižším z obou rohů.

## 16:40 — přesné řešení ověřeno a zapojeno

Vlastní přepočet po opravě, řada Růst × pokles:

| Vzdálenost oka | Odchylka hřebene zepředu / v zrcadle | Přesah do stran | Zešikmení vyššího rohu nahoře |
|---|---|---|---|
| 30 cm | < 10⁻¹³ mm / 0,0005 mm | 0 | 13,8 mm |
| 50 cm | < 10⁻¹³ mm / 0,00006 mm | 0 | 8,5 mm |
| 2 m | < 10⁻¹² mm / 0,0000001 mm | 0 | 2,2 mm |

`sim/verify.js` prochází včetně nového případu (uzavřenost a objem sítě v přesném režimu). Stránka používá přesný výpočet, kdykoli je vzdálenost oka konečná; korekce úhlů prvního řádu v kódu zůstala, ale stránka ji už nevolá. V prohlížeči s kamerou v oku ve vzdálenosti 50 cm: graf zepředu roste, v zrcadle klesá, oba vypadají jako svislé desky v perspektivě, vyšší rohy jsou šikmé. Horní rám zrcadla je v tomto pohledu mimo výřez.

Nezměřeno: jak moc iluzi rozbije, když se oko od nastavené polohy odchýlí.

## Po skončení — stránka nešla otevřít z disku

Zadavatel otevřel `docs/index.html` dvojklikem a prohlížeč zablokoval načtení `js/app.js` (modul ze schématu `file://`). Stránku jsem zkoušel jen přes lokální server, takže jsem na to nepřišel. Oprava: `app.js` je teď obyčejný skript, Three.js načítá krátký modul vložený přímo v HTML, který z disku funguje. Přes server ověřeno (náhled se vykreslí, konzole čistá). Otevření přímo z disku jsem ověřit nemohl, nástroj pro prohlížeč schéma `file://` blokuje.

## Po skončení — popularizační stránka a zveřejnění

Na pokyn zadavatele vznikla popularizační stránka `docs/index.html`; původní nástroj se přestěhoval do `docs/nastroj.html`. Výpočet ukázky na stránce jsem porovnal s `geometry.js` (shoda na 10⁻¹⁴ mm). Poté na pokyn zadavatele zveřejněno jako repozitář `aixp-cz/mirror-chart`.
