# Heading Lab

Radarový trénink odhadu headingů, připravený pro GitHub Pages. Funguje bez instalace, sestavování a serverové části. Rozhraní používá vlastní radarovou grafiku inspirovanou ATC pracovišti, včetně symbolu letadla, leaderu, labelu a waypointu.

## Spuštění

Rozbal ZIP do nové složky a otevři **Heading_Lab.html** v běžném prohlížeči. Tato samostatná verze obsahuje vše uvnitř jednoho souboru, takže se nemohou promíchat staré a nové skripty nebo styly. Můžeš ji také přejmenovat na `index.html` a samotnou nahrát na GitHub Pages.

Součástí balíčku zůstává i **index.html** s oddělenými zdrojovými soubory, určený pro další úpravy. Při jeho použití ponech všechny soubory ve stejné složce a při aktualizaci nahraď celý balíček. Odkazy na skripty a styly obsahují verzi, aby si prohlížeč vyžádal aktuální soubory. Verze 1.6 je viditelná v patičce.

Aplikace nemá externí knihovny, fonty ani jiné síťové závislosti.

## GitHub Pages

1. Vytvoř na GitHubu repozitář, například `heading-lab`.
2. Nahraj **obsah** této složky do jeho kořene. V kořeni musí být přímo `index.html`, `styles.css`, `engine.js`, `sector.js`, `stats.js`, `analytics.js`, `app.js` a `favicon.svg`. Přidej také `.nojekyll`, pokud jej při nahrávání vidíš.
3. V repozitáři otevři **Settings → Pages**.
4. V části **Build and deployment → Source** vyber **Deploy from a branch**.
5. Vyber větev **main**, složku **/(root)** a klikni na **Save**.
6. Po dokončení publikování najdeš adresu hry na téže stránce. Případný průběh a chyby jsou v záložce **Actions**.

Použité cesty jsou relativní, takže hra funguje i v podadresáři projektového webu. `tests/` a tento návod můžeš v repozitáři ponechat; běh hry je nepotřebuje.

Pro nejjednodušší nasazení můžeš místo více souborů nahrát jen `Heading_Lab.html` přejmenovaný na `index.html`. V takovém případě při dalších aktualizacích nahrazuj tento jediný soubor.

Postup podle [oficiální dokumentace GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Dostupnost Pages pro soukromý repozitář závisí na plánu účtu.

## Nezávislá nastavení

| Nastavení | Easy | Medium | Hard |
| --- | --- | --- | --- |
| Růžice | značky po 30° | značky po 90° | růžice je skrytá |
| Krok cílů | 30° | 15° | 5° |

Ve statickém režimu krok znamená, že správný heading je násobkem zvolené hodnoty. V pohyblivém režimu to platí pro výchozí polohu. Stejný heading se nevygeneruje dvakrát za sebou. Vzdálenost waypointu se mírně mění; nemění úhlovou obtížnost.

- **Čísla stupňů:** samostatný přepínač u růžice. Ve výchozím nastavení jsou vypnutá: zůstává kruh a značky podle obtížnosti, číselné hodnoty se nezobrazují. Volba se pamatuje pro další cvičení. V režimu Hard zůstává růžice skrytá i při zapnutých číslech. Čísla správného řešení v rozboru se tímto přepínačem neskrývají.
- **Tolerance zásahu:** samostatně od 0° do ±15°. Hranice je včetně; při ±5° se odchylka přesně 5° počítá jako zásah.
- **Náhodná poloha letadla:** samostatný přepínač, výchozí stav vypnuto. Každý nový cíl začíná s letadlem mimo střed pevné růžice. Letadlo i waypoint se generují v přehledné části radaru a jejich vzájemný směr zachovává zvolený krok 30°/15°/5°. Lze kombinovat s pohybem; růžice a vzdálenostní kruhy v tomto módu zůstávají na místě. Hodnotí se vždy směr od skutečné polohy letadla k waypointu.
- **Pohyb letadla:** volitelný, ve výchozím nastavení vypnutý. Poloha se mění po 2,5 s podle GS (kt) a zobrazeného vektoru. Waypoint zůstává na stejném místě, růžice a vzdálenostní kruhy sledují letadlo, pokud není zapnutá náhodná poloha. Měřítko je 25 souřadnicových jednotek na NM; vnější vzdálenostní kruh má poloměr 10 NM. Při delším letu se výřez radaru podle potřeby rozšíří, aby se růžice neořízla.
- **Heading při pohybu:** krok cílů 30°/15°/5° platí pro výchozí směr. Po posunu se aktuální směr k waypointu zaokrouhluje na celé stupně. I s nulovou tolerancí jde tedy zadat přesnou odpověď. Hodnotí se poslední zobrazená radarová poloha, nikoli neviditelný posun v okamžiku stisku Enteru.
- **Pauza a rozbor:** zastavují i pohyb letadla. Nový waypoint začíná s letadlem ve středu nebo v náhodné poloze podle nastavení.
- **Volný trénink:** bez časového limitu, ukončuje se ručně.
- **Test na čas:** 60, 120 nebo 180 sekund aktivního odpovídání. Rozbor a pauza se do limitu nepočítají. Nezodpovězený cíl při vypršení času je chyba a zobrazí se jeho řešení.
- **Nastavení během cvičení:** zůstává uzamčené, aby výsledky patřily stejné kombinaci podmínek. Ukonči cvičení, uprav hodnoty a začni nové.

## Rychlost pohybu a růžice SimCity (verze 1.6)

**Rychlost pohybu** nastavíš při zapnutém pohybu: 0,25×, 0,5×, 1×, 2×, 5×, 10× nebo 20×. Násobí vzdálenost, kterou letadlo uletí podle GS za radarový krok 2,5 s. Při 1× platí skutečná GS z labelu. Násobek nemění GS v labelu, frekvenci radarových kroků, čas odpovědi ani délku testu. Platí v obou prostředích a pamatuje se. Během cvičení zůstává uzamčený; rychlost změníš před dalším cvičením.

V nastavení **Prostředí → Růžice SimCity** se zobrazí mapa převzatá ze stejného zdroje jako náš SimCity ACS Lab: kruhový FIR o poloměru 49 NM, CAP, 12 obvodových bodů ERL/FWE/KLF/BAY/LEG/NIT/WGM/CDA/LDZ/KSC/GPZ/VOK, vnitřní body WUR/OKC/MDF/HAM/BKD, radiály, vzdálenosti a orientační polygony MAZE NORTH/SOUTH. Nejde o nový ATC simulátor s provozem; zůstává zde jeden headingový úkol.

- Každý nový cíl začíná s letadlem přesně na náhodném vstupním bodě a s jiným, zeleně zvýrazněným výstupním bodem. Štítek vpravo nahoře uvádí vstup i výstup.
- Současný vektor letadla míří z hranice směrem k CAP. Hledáš nový heading od **aktuální polohy letadla přímo k výstupnímu bodu**. Letadlo podle tvé odpovědi skutečně nezatáčí; po odeslání dostaneš stejný rozbor jako v klasické hře.
- Pohyb je nezávislý přepínač. Pokud je vypnutý, řešíš statické vstupní situace. Pokud je zapnutý, letadlo se po 2,5 s posouvá podle své GS a zvoleného násobku. Mapa a růžice zůstávají pevné, správná odpověď se aktualizuje. Pauza i rozbor pohyb zastavují.
- Pevné body po 30° určují přímé spojnice s výchozími headingy po 15°. Easy (krok 30°) z nich vybírá pouze násobky 30°; Medium a Hard mají v tomto prostředí stejné dostupné výchozí dvojice. Při pohybu mohou správné celočíselné headingy ležet i mimo tuto síť. Nulová tolerance stále dovoluje přesnou celočíselnou odpověď.
- Obtížnost růžice a přepínač čísel ovládají přidaný kompas. Samotná mapa s radiálami a názvy bodů zůstává zobrazená i při skrytém kompasu, protože tvoří prostředí tohoto módu. Čísla vzdáleností na mapě nejsou headingové popisky.
- Náhodná poloha letadla je v SimCity neaktivní, protože start určuje vstupní bod. Její volba se pamatuje pro návrat na klasický radar.
- Při velmi dlouhém čekání nebo vysokém násobku se pohyb zastaví 0,5 NM před protilehlou hranicí FIR. Tím letadlo neodletí z mapy a nemůže splynout s výstupním bodem. Stav ukazuje radarová poznámka. Čas odpovědi/testu dál běží.
- Terč i historie ukládají nové prostředí a rychlost. Souhrn všech dat zůstává společný; pro srovnání stejných podmínek vyber aktuální nebo uložené nastavení. Starší data bez těchto voleb se převedou jako klasický radar při 1×. Rychlost při vypnutém pohybu a náhodná poloha v SimCity netvoří zbytečně další statistické profily.

## Jak se hraje

Sever je nahoře. Poloha letadla vůči růžici závisí na zvoleném režimu. Zadej heading směrem k zelenému waypointu a potvrď jej Enterem. Kratší zápis, například `90`, se přijímá jako `090`. `000` i `360` znamenají sever; rozhraní sever zobrazuje jako `360`.

Hra předpokládá bezvětří. Hledaný heading se tedy shoduje se směrem k waypointu. Krátký modrý vektor a údaj `Hxxx` u labelu znázorňují **současný** směr letadla; neukazují řešení. Ve statickém režimu se letadlo nepohybuje; pohyb lze zapnout samostatně. Waypointy ani jejich umístění nepředstavují skutečnou navigační mapu.

Po odpovědi se objeví:

- zelená spojnice a správný heading,
- červený přerušovaný směr zadané odpovědi,
- vyznačený rozdíl směrů a číselná odchylka,
- vysvětlení, zda odpověď leží vlevo, nebo vpravo od správného směru.

Při přesné odpovědi obě čáry splývají; při pohybu se mohou lišit o zaokrouhlení směru na celé stupně (nejvýše půl stupně). Odchylka se vždy počítá nejkratší cestou přes sever: zadání 005° při cíli 355° znamená +10°, ne −350°. Další cíl se zobrazí až po dalším Enteru nebo kliknutí.

## Ovládání

| Ovládání | Akce |
| --- | --- |
| 0–9 / číselná tlačítka | zadání headingu |
| Enter | potvrzení odpovědi / další waypoint / výsledky po vypršení času |
| Backspace | smazání poslední číslice |
| Escape při zadávání / CLR | vymazání headingu |
| P / tlačítko Pauza | pozastavení a pokračování |
| ? | nápověda |

Přepnutí do jiné karty při zadávání automaticky hru pozastaví. Po návratu je potřeba pokračování potvrdit. Otevření nápovědy, historie nebo dlouhodobých statistik také pozastaví rozehrané cvičení.

## Statistiky

Hra ukazuje počet zásahů, procentní úspěšnost, průměrnou absolutní odchylku a průměrný čas zadané odpovědi. Nezodpovězený cíl při vypršení času snižuje úspěšnost, ale nevstupuje do průměrné úhlové odchylky ani času zadaných odpovědí.

Dokončené cvičení obsahuje i tabulku jednotlivých odpovědí. Posledních 20 dokončených cvičení a zvolená nastavení zůstávají v místním úložišti prohlížeče. Historie se nesynchronizuje mezi zařízeními. Rozehrané cvičení se po obnovení stránky neobnovuje. V některých prohlížečích nemusí být ukládání při otevření souboru přes `file://` dostupné; samotný trénink funguje dál.

### Dlouhodobá mapa headingů (od verze 1.5)

Tlačítko **Statistiky** v záhlaví otevře terč s barevnými hotspoty, který shrnuje všechny dosud zaznamenané pokusy. Herní radar ani hodnocení se tím nemění.

- **Za celou dobu:** každá vyhodnocená odpověď se zapíše hned, i před ukončením cvičení. Započítá se také cíl bez odpovědi při vypršení testu. Obnovení stránky ani ukončení cvičení ji znovu nezapočítá. Cíl opuštěný bez odpovědi před vypršením limitu se nepočítá.
- **Bez limitu 20 cvičení:** dlouhodobé součty jsou nezávislé na nedávné historii. Ukládají se kompaktní počty a součty pro každý skutečný cílový heading (0–359°) a nastavení; neukládá se neomezený seznam jednotlivých odpovědí. Výsledky tak zůstávají i po vypadnutí cvičení z poslední dvacítky. Platí dostupná kapacita místního úložiště prohlížeče.
- **Převod starých dat:** při prvním spuštění se jednou převedou odpovědi z až 20 dokončených cvičení, která má daný prohlížeč ještě uložená. Dříve odstraněná cvičení a dřívější nedokončené tréninky obnovit nelze.
- **Terč:** přepíná se mezi průměrnou absolutní odchylkou, úspěšností a průměrným časem odpovědi. Zelená značí příznivější výsledek, červená méně příznivý, šedá chybějící data. Kruhy jsou orientační, nejsou stupnicí odchylky. Velikost hotspotu neznamená počet pokusů; ten najdeš po výběru sektoru nebo v tabulce. Barevná stupnice je pevná: odchylka 0–15° a více, úspěšnost 100–0 %, čas 3 s a méně až 12 s a více.
- **Směry:** sektory po 30° nebo kvadranty po 90°. Například sektor 180–209° obsahuje správné headingy 180 až 209 včetně. Rozhoduje směr od aktuální polohy letadla k waypointu v okamžiku odeslání, včetně pohyblivého režimu; nezáleží na absolutní poloze waypointu vůči středu růžice. Sever 000°/360° je ve stejném sektoru.
- **Detail směru:** ukazuje počet cílů, zásahy, průměrnou odchylku, čas, cíle bez odpovědi a průměrnou podepsanou odchylku (vpravo/vlevo). Podepsané chyby se mohou vzájemně vyrušit, proto slouží k posouzení stranové tendence, nikoli celkové přesnosti.
- **Silné a slabé stránky:** porovnávají sektory podle zvolené metriky. Pro označení potřebují alespoň dva sektory s nejméně 5 relevantními pokusy a rozdílným výsledkem. U času a odchylky jde o 5 zadaných odpovědí; u úspěšnosti o 5 cílů včetně vypršení času. Jde o popis tvých výsledků, nikoli srovnání s ostatními hráči.
- **Filtr:** souhrn všech nastavení, aktuální nastavení hry nebo konkrétní uložená kombinace. Růžice, čísla, krok, tolerance, pohyb, náhodná poloha a režim se filtrují společně. V testu se rozlišuje i délka limitu. Úspěšnost vždy používá toleranci platnou při dané odpovědi. Průměry jsou vážené počtem odpovědí, nikoli průměrem průměrů cvičení.
- **Místní data:** ukládají se pod klíčem `heading-lab.analytics.v1` v localStorage. Jsou dostupná v témže prohlížeči a profilu pro stejný webový původ. Na GitHub Pages zachovej stávající adresu; jiné zařízení, prohlížeč, anonymní okno, změna adresy nebo vymazání dat mohou mít vlastní prázdnou statistiku. Soukromá okna mohou data při zavření smazat. Hra nic neposílá na server.
- **Záloha:** export JSON obsahuje celý dlouhodobý souhrn včetně všech nastavení, i při zapnutém filtru. Neobsahuje podrobnou nedávnou historii ani rozehrané cvičení. Obnova ukáže náhled a po potvrzení souhrn nahradí; zálohy se nesčítají, aby nemohly zdvojit stejná data. Stávající historie posledních 20 cvičení zůstane beze změny. Neplatná záloha se odmítne.
- **Nedostupné úložiště:** hra zobrazí varování a dovolí export dočasných výsledků. Poškozená uložená statistika se automaticky nepřepisuje.

## Úpravy kódu

| Soubor | Obsah |
| --- | --- |
| `index.html` | struktura rozhraní a nápověda |
| `styles.css` | vzhled radaru a responzivní zobrazení |
| `engine.js` | převody headingů, generování cílů a hodnocení |
| `sector.js` | souřadnice mapy SimCity, vstupní/výstupní dvojice a pohyb v sektoru |
| `stats.js` | dlouhodobé součty, směrové sektory, převod historie a ověřování záloh |
| `analytics.js` | terč, dlouhodobý přehled, místní ukládání a zálohy |
| `app.js` | vykreslování, ovládání, časovač a historie |
| `tests/engine.test.cjs` | matematické a hodnoticí testy |
| `tests/stats.test.cjs` | převod historie, trvalé součty, filtry, sektory a validace |
| `tests/sector.test.cjs` | geometrie SimCity, generování dvojic, násobky rychlosti a hranice FIR |

Výchozí hodnoty změníš v `DEFAULT` v `app.js`. Prohlížeč s uloženým nastavením použije vlastní poslední hodnoty. Barvy jsou definované v CSS proměnných a v konstantě `COLORS` v `app.js`. Cvičné callsigny a názvy bodů jsou ve stejném souboru.

Testy se spouštějí pomocí Node.js:

```sh
node --test tests/*.test.cjs
```

Jde o samostatnou osobní tréninkovou hru. Nepoužívá software, logo ani grafické soubory TopSky nebo EUROCONTROLu.

Po úpravě zdrojů vytvoříš znovu samostatné HTML a ZIP příkazem `python3 build_release.py`.
