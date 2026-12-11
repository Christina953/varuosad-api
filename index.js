const fs = require('fs');
const readline = require('readline');
const express = require('express');

// Funktsioon, mis annab vastu puhta väärtuse
function clean(value) {
  return value
    .replaceAll('"', '')   // eemaldame kõik jutumärgid
    .trim();               // eemaldame tühikud algusest ja lõpust
}

// Funktsioon, mis teeb tekstist numbri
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

// Siia kogume kõik varuosad. See ongi meie "andmed mälus".
const spareParts = [];

// Loome Expressi rakenduse (meie veebiserver)
const app = express();

// Port, millel server kuulab
const PORT = 3300;

// Mitu tulemust ühel lehel
const PAGE_SIZE = 30;

// Veerud, mille järgi saab sorteerida
const SORT_FIELDS = ['sn', 'name', 'brand', 'price', 'priceVat','stock',
  'stock1', 'stock2', 'stock3', 'stock4', 'stock5'];

// Endpoint: GET /spare-parts
// Toetab otsingut: ?sn=polt
app.get('/spare-parts', (req, res) => {
  // Alguses on tulemuseks kõik varuosad
  let result = spareParts;

  // Loeme URL-ist parameetri ?name=...
  const name = req.query.name;

  // Kui name parameeter on olemas, filtreerime
  if (name) {
    const nameSearch = name.toLowerCase();   // otsingusõna väiketähtedeks

    result = result.filter((part) => {
      // Jätame alles ainult need, mille nimi sisaldab otsingusõna
      return part.name.toLowerCase().includes(nameSearch);
    });
  }

  // ?sn=... otsing
  const sn = req.query.sn;
  if (sn) {
    const snSearch = sn.toUpperCase();
    result = result.filter((part) => {
      return part.sn.toUpperCase().startsWith(snSearch);
    });
  }
    // ?inStock=true – ainult need, mida on laos
  if (req.query.inStock === 'true') {
    result = result.filter((part) => part.stock > 0);
  }

  // ?sort=... sorteerimine (nt ?sort=price või ?sort=-price)
  const sort = req.query.sort;

  if (sort) {
    let field = sort;     // veeru nimi
    let direction = 1;    // 1 = kasvav, -1 = kahanev

    // Kui algab miinusega, on järjestus kahanev
    if (sort.startsWith('-')) {
      field = sort.slice(1);   // eemaldame esimese märgi ('-price' -> 'price')
      direction = -1;
    }

    // Lubame ainult teadaolevaid veerge
    if (!SORT_FIELDS.includes(field)) {
      return res.status(400).json({ error: 'Tundmatu sorteerimisveerg: ' + field });
    }

    // Teeme koopia ja sorteerime seda (algset massiivi EI muuda)
    result = [...result].sort((a, b) => {
      const x = a[field];
      const y = b[field];

      if (typeof x === 'number') {
        return (x - y) * direction;            // arvude võrdlus
      }
      return x.localeCompare(y) * direction;   // teksti võrdlus
    });
  }

  // ?page=... lehekülgedeks jagamine
  // Query parameeter on alati TEKST, teeme sellest täisarvu
  let page = parseInt(req.query.page);

  // Kui page puudub, pole number või on väiksem kui 1, kasutame lehte 1
  if (Number.isNaN(page) || page < 1) {
    page = 1;
  }

  const total = result.length;                      // mitu tulemust kokku (pärast filtreerimist)
  const totalPages = Math.ceil(total / PAGE_SIZE);  // mitu lehte kokku

  const start = (page - 1) * PAGE_SIZE;             // kust alustada
  const end = start + PAGE_SIZE;                    // kus lõpetada

  // Saadame vastuse koos lehtede infoga
  res.json({
    page: page,
    pageSize: PAGE_SIZE,
    total: total,
    totalPages: totalPages,
    data: result.slice(start, end)
  });
});

// Iga rea jaoks: teeme reast objekti ja lisame massiivi
rl.on('line', (line) => {
  count++;

  // Lõikame rea tabulaatori kohalt tükkideks
  const parts = line.split('\t');

  // Teeme tükkidest objekti. Vasakul on välja nimi, paremal väärtus.
  const part = {
    sn: clean(parts[0]),          // tootekood – jääb TEKSTIKS!
    name: clean(parts[1]),        // nimi
    stock1: toNumber(parts[2]),   // ladu 1 laoseis
    stock2: toNumber(parts[3]),   // ladu 2 laoseis
    stock3: toNumber(parts[4]),   // ladu 3 laoseis
    stock4: toNumber(parts[5]),   // ladu 4 laoseis
    stock5: toNumber(parts[6]),   // ladu 5 laoseis
    // parts[7] on alati tühi, jätame vahele
    price: toNumber(parts[8]),    // hind ilma käibemaksuta
    brand: clean(parts[9]),       // mark
    priceVat: toNumber(parts[10]) // hind käibemaksuga
  };

  // Lisame objekti massiivi lõppu
  part.stock = part.stock1 + part.stock2 + part.stock3 + part.stock4 + part.stock5;
  spareParts.push(part);
});

// Kui fail on lõpuni loetud: käivitame serveri
rl.on('close', () => {
  console.log('Varuosi mälus:', spareParts.length);

  // Käivitame serveri alles nüüd, kui andmed on laaditud
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server töötab: http://localhost:${PORT}/spare-parts`);
  });
});