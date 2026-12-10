# Varuosade API – märkmed

## Samm 1–2: seadistus
- Node.js v26 oli juba olemas (`node -v`)
- PowerShell blokeeris npm-i → kasutan **Git Bashi**
- Projekti kaust: `varuosad-api`, sees `LE.txt`
- `npm init -y` → tekkis `package.json` (projekti "isikukaart")
- `npm install express` → tekkis `node_modules` kaust (ei muuda käsitsi)

## Andmefail LE.txt
- Väljad eraldatud **tabulaatoriga** (`\t`), mitte komaga
- Iga väärtus on jutumärkides, päiserida pole
- Hindades on koma (`32,075`) → tuleb asendada punktiga
- Mõned täpitähed on juba failis katki (ekspordi viga, mitte minu oma)

| Indeks | Väli | Tähendus |
|---|---|---|
| 0 | `sn` | tootekood (jääb TEKSTIKS, muidu kaovad eesolevad nullid) |
| 1 | `name` | nimi |
| 2–6 | `stock1`…`stock5` | 5 lao laoseisud |
| 7 | – | alati tühi, jätan vahele |
| 8 | `price` | hind ilma KM-ta |
| 9 | `brand` | mark |
| 10 | `priceVat` | hind KM-ga (= price × 1,2) |

## Olulised mõisted
- **Rida-realt lugemine** (`createReadStream` + `readline`): suur fail ei tule korraga mällu
- **Sündmused**: `line` käivitub iga rea jaoks, `close` üks kord lõpus
- **Asünkroonne**: Node ei oota faili lugemist ära, seepärast käivitan serveri alles `close` sees
- **"Andmed mälus"** = massiiv `spareParts`, mis elab seni, kuni server töötab
- `const` = ei muutu, `let` = muutub
- `NaN` = "Not a Number", tuleb kui tekstist ei saa arvu teha
- **Query parameeter**: `?` järel olev osa URL-is, `nimi=väärtus`, mitu tükki `&`-ga. Express paneb need objekti `req.query`. Väärtused on alati **tekst**.
- **`filter`**: teeb UUE massiivi, algne `spareParts` jääb puutumata
- **`sort`**: muudab massiivi KOHAPEAL → seepärast sorteerin koopiat `[...result]`
- **Järjekord endpointis**: filtreeri → sorteeri → jaga lehtedeks
- **Lehekülg**: `start = (page - 1) * 30`, `totalPages = Math.ceil(total / 30)`
- **Staatuskood 400** = "sinu päring on vigane" (nt tundmatu sorteerimisveerg)
- **Ploki skoop**: `const` elab ainult oma `{ }` sees → kaks `const search` eri `if`-plokkides ei sega teineteist
- Muutuja ümbernimetamisel muuda KÕIK kasutuskohad (VS Code: klõps nimel → **F2**)

## Paketihaldur
| Keel | Paketihaldur | Projekti fail |
|---|---|---|
| JavaScript / Node.js | **npm** | `package.json` |

| Käsk | Mida teeb |
|---|---|
| `npm init -y` | loob `package.json` (üks kord, projekti alguses) |
| `npm install express` | paigaldab ühe teegi ja lisab selle `package.json` → `dependencies` alla |
| `npm install` | paigaldab KÕIK `package.json`-is kirjas olevad teegid (nt pärast GitHubist allalaadimist) |
| `npm start` | käivitab `scripts.start` käsu |
| `npm run dev` | käivitab `scripts.dev` käsu |

**Failid:**
- `package.json` – projekti kirjeldus, teekide nimekiri, käivituskäsud. **Läheb Giti.**
- `package-lock.json` – täpsed versioonid. **Läheb Giti.**
- `node_modules/` – paigaldatud teekide kood. **EI lähe Giti** (`.gitignore`), taastatakse `npm install`-iga.

## Kuidas projekti käivitada

### A) Minu arvutis (kõik on juba paigaldatud)
**Variant 1 – VS Code'iga:**
1. Git Bashis: `code varuosad-api` (või VS Code → File → Open Folder → `varuosad-api`)
2. VS Code'is: Terminal → New Terminal (avaneb juba õiges kaustas)
3. `node index.js` või `npm start` (teevad sama)

**Variant 2 – ainult Git Bashiga:**
1. Ava Git Bash
2. `cd varuosad-api` (kontroll: `ls` näitab `index.js`, `LE.txt`, `package.json`)
3. `node index.js` või `npm start`

**Mõlemal juhul:** oota, kuni terminal näitab:
```
Varuosi mälus: 108866
Server töötab: http://localhost:3300/spare-parts
```
5. Ava brauseris http://localhost:3300/spare-parts
6. Peatamine: **Ctrl+C**
7. 
### B) Uues arvutis / GitHubist alla laaditud projekt
1. Paigalda **Node.js** (nodejs.org, LTS) – npm tuleb kaasa
2. Kontrolli: `node -v` ja `npm -v`
3. Lae projekt alla (nt `git clone ...`) ja mine kausta: `cd varuosad-api`
4. Pane `LE.txt` projekti kausta (suurt andmefaili ei pruugi Gitis olla)
5. `npm install` – laadib alla Expressi (`node_modules` tekib)
6. `npm start`
7. Brauseris http://localhost:3300/spare-parts

## Testlingid (lõplik versioon)
 
| Link | Oodatav tulemus |
|---|---|
| http://localhost:3300/spare-parts | leht 1, `total: 108866`, `totalPages: 3629` |
| http://localhost:3300/spare-parts?page=2 | teine leht |
| http://localhost:3300/spare-parts?page=3629 | viimane leht, 26 varuosa |
| http://localhost:3300/spare-parts?page=abc | leht 1 |
| http://localhost:3300/spare-parts?name=polt | nimes "polt" (ka "Kardaanipolt") |
| http://localhost:3300/spare-parts?sn=0060025023a | 1 tulemus: Kardaanipolt |
| http://localhost:3300/spare-parts?sort=-price | kalleim ees: "Short Engine N74B60A", 29152,5 € |
| http://localhost:3300/spare-parts?name=laager&sn=0054&sort=-price | 2 laagrit, 47 € enne 44,71 € |
| http://localhost:3300/spare-parts?sort=hind | 400: `Tundmatu sorteerimisveerg: hind` |
---

## VANA VERSIOON – Hinne 3 (andmed mällu + JSON vastus)

Tagastab lihtsalt esimesed 30 varuosa, ilma otsinguta.
Test: http://localhost:3300/spare-parts

```js
const fs = require('fs');
const readline = require('readline');
const express = require('express');

// Funktsioon, mis annab vastu puhta väärtuse
function clean(value) {
    return value
        .replaceAll('"', '')   // eemaldame kõik jutumärgid
        .trim();               // eemaldame tühikud algusest ja lõpust
}

// Funktsioon mis teeb tekstist numbri
function toNumber(value) {
    const text = clean(value).replace(',', '.'); // puhastame ja asendame koma punktiga
    const number = parseFloat(text);              // teeme tekstist arvu

    // Kui arvu ei saanud teha (nt tühi tekst), tagastame 0
    if (Number.isNaN(number)) {
        return 0;
    }

    return number;
}

const stream = fs.createReadStream('LE.txt', { encoding: 'utf8' });
const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

let count = 0;

// Siia kogume kõik varuosad.
const spareParts = [];

// Loome Expressi rakenduse (meie veebiserver)
const app = express();

// Port, millel server kuulab
const PORT = 3300;

// Endpoint: kui keegi teeb GET päringu aadressile /spare-parts
app.get('/spare-parts', (req, res) => {
  // Saadame vastuseks esimesed 30 varuosa JSON formaadis
  res.json(spareParts.slice(0, 30));
});

rl.on('line', (line) => {
  count++;

  // Lõikame rea tabulaatori kohalt tükkideks
  const parts = line.split('\t');

  // Teeme tükkidest objekti. Vasakul on välja nimi, paremal väärtus.
  const part = {
    sn: clean(parts[0]),         // tootekood – jääb TEKSTIKS!
    name: clean(parts[1]),       // nimi
    stock1: toNumber(parts[2]),  // ladu 1 laoseis
    stock2: toNumber(parts[3]),  // ladu 2 laoseis
    stock3: toNumber(parts[4]),  // ladu 3 laoseis
    stock4: toNumber(parts[5]),  // ladu 4 laoseis
    stock5: toNumber(parts[6]),  // ladu 5 laoseis
                                 // parts[7] on alati tühi, jätame vahele
    price: toNumber(parts[8]),   // hind ilma käibemaksuta
    brand: clean(parts[9]),      // mark
    priceVat: toNumber(parts[10]) // hind käibemaksuga
  };

  // Lisame objekti massiivi lõppu
  spareParts.push(part);
});

rl.on('close', () => {
  console.log('Varuosi mälus:', spareParts.length);

  // Käivitame serveri alles nüüd, kui andmed on laaditud
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server töötab: http://localhost:${PORT}/spare-parts`);
  });
});
```

### Mida õppisin selle sammu juures
- `res.json(...)` teeb andmetest JSON-i ja saadab vastuse
- `.slice(0, 30)` võtab massiivist esimesed 30 (kõike korraga ei saada – liiga suur)
- Tulemüüri akent pole vaja lubada – `127.0.0.1` tähendab "ainult see arvuti"
- Server: käivitan `node index.js`, peatan **Ctrl+C**, pärast muudatust käivitan uuesti

## LÕPLIK VERSIOONI LÜHIKOKKUVÕTE

## 1. osa: andmed mällu (käivitub üks kord, programmi alguses)
 
1. **Tööriistade laadimine:** `require` toob sisse `fs` (failid), `readline` (read) ja `express` (veebiserver).
2. **Abifunktsioonid:**
   - `clean` eemaldab jutumärgid ja üleliigsed tühikud.
   - `toNumber` teeb hinnatekstist arvu (koma → punkt, vigase väärtuse asemel 0).
3. **Faili avamine voona:** `createReadStream` + `readline` loevad `LE.txt` faili **rida-realt**, et ka suur fail ei täidaks mälu.
4. **Iga rea töötlemine** (`rl.on('line')`):
   - `split('\t')` lõikab rea tabulaatori kohalt 11 tükiks,
   - tükkidest tehakse objekt (`sn`, `name`, `stock1–5`, `price`, `brand`, `priceVat`),
   - `push` lisab objekti massiivi `spareParts`. **See massiiv ongi "andmed mälus".**
5. **Serveri käivitamine** (`rl.on('close')`): alles siis, kui kogu fail on loetud, käivitub `app.listen` pordil 3300. Nii ei saa keegi päringut teha poolikute andmete peal.

---
 
## 2. osa: päringule vastamine (käivitub iga päringu korral)
 
Kui keegi avab `/spare-parts?...`, käivitub `app.get` funktsioon ja teeb järjest:
 
6. **Alustab kõigist varuosadest:** `let result = spareParts`.
7. **Filtreerib nime järgi** (`?name=`): jätab alles need, mille nimi **sisaldab** otsingusõna. Suur- ja väiketähtedel pole vahet.
8. **Filtreerib tootekoodi järgi** (`?sn=`): jätab alles need, mille kood **algab** otsingusõnaga.
9. **Sorteerib** (`?sort=price` või `?sort=-price`): kontrollib, kas veerg on lubatud (muidu viga 400), teeb massiivist **koopia** ja sorteerib seda. Arve võrreldakse arvudena, teksti tähestiku järgi.
10. **Jagab lehtedeks** (`?page=`): arvutab, mitu tulemust vahele jätta (`(page − 1) × 30`), ja võtab järgmised 30.
11. **Saadab vastuse JSON-ina:** `page`, `pageSize`, `total`, `totalPages` ja `data` (varuosad).
---
 
## Kõige olulisem mõte
 
**Fail loetakse üks kord, päringud tulevad mälust.**
 
Järjekord on alati: **filtreeri → sorteeri → jaga lehtedeks**. Nii sorteeritakse ja loendatakse kogu tulemust, mitte ainult ühte lehte.
 
```
LE.txt ──(rida-realt)──> spareParts (mälus)
                              │
   päring /spare-parts?...    ▼
                         filtreeri (name, sn)
                              ▼
                         sorteeri (sort)
                              ▼
                         jaga lehtedeks (page)
                              ▼
                         JSON vastus
```