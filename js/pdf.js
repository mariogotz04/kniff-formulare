/* Kniff Formulare – PDF-Schreiber
   Schreibt echte PDFs (Text als Text, Schrift eingebettet) ohne fremde Bibliothek.
   Teil 1: TrueType-Datei lesen (Zeichen → Glyphe, Breiten).
   Teil 2: PDF aus Seiten mit Text, Flächen und Pfaden zusammensetzen. */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});

  /* ---------- Teil 1: Schrift lesen ---------- */

  function liesSchrift(bytes) {
    var d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var anzahl = d.getUint16(4);
    var tab = {};
    for (var i = 0; i < anzahl; i++) {
      var o = 12 + i * 16;
      var tag = String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
      tab[tag] = { off: d.getUint32(o + 8), len: d.getUint32(o + 12) };
    }
    ['head', 'hhea', 'maxp', 'hmtx', 'cmap'].forEach(function (t) {
      if (!tab[t]) throw new Error('Schriftdatei unvollständig: Tabelle ' + t + ' fehlt');
    });
    var head = tab.head.off;
    var upm = d.getUint16(head + 18);
    var bbox = [d.getInt16(head + 36), d.getInt16(head + 38), d.getInt16(head + 40), d.getInt16(head + 42)];
    var hhea = tab.hhea.off;
    var auf = d.getInt16(hhea + 4);
    var ab = d.getInt16(hhea + 6);
    var anzahlHM = d.getUint16(hhea + 34);
    var glyphen = d.getUint16(tab.maxp.off + 4);
    var hmtx = tab.hmtx.off;
    var breiten = new Array(glyphen);
    var letzte = 0;
    for (var g = 0; g < glyphen; g++) {
      if (g < anzahlHM) letzte = d.getUint16(hmtx + g * 4);
      breiten[g] = letzte;
    }
    var versal = 700;
    if (tab['OS/2'] && d.getUint16(tab['OS/2'].off) >= 2) versal = d.getInt16(tab['OS/2'].off + 88);

    // Zeichentabelle (cmap, Format 4)
    var cmap = tab.cmap.off;
    var teile = d.getUint16(cmap + 2);
    var sub = -1;
    for (var s = 0; s < teile; s++) {
      var plattform = d.getUint16(cmap + 4 + s * 8);
      var kodierung = d.getUint16(cmap + 6 + s * 8);
      var versatz = d.getUint32(cmap + 8 + s * 8);
      if (d.getUint16(cmap + versatz) !== 4) continue;
      if (plattform === 3 && kodierung === 1) { sub = cmap + versatz; break; }
      if (plattform === 0 && sub < 0) sub = cmap + versatz;
    }
    if (sub < 0) throw new Error('Schriftdatei: keine passende Zeichentabelle gefunden');
    var segX2 = d.getUint16(sub + 6);
    var endPos = sub + 14;
    var startPos = endPos + segX2 + 2;
    var deltaPos = startPos + segX2;
    var bereichPos = deltaPos + segX2;
    var zeichen = new Map();
    for (var k = 0; k < segX2; k += 2) {
      var ende = d.getUint16(endPos + k);
      var start = d.getUint16(startPos + k);
      var delta = d.getInt16(deltaPos + k);
      var bereich = d.getUint16(bereichPos + k);
      if (start === 0xffff) continue;
      for (var c = start; c <= ende; c++) {
        var gid;
        if (bereich === 0) {
          gid = (c + delta) & 0xffff;
        } else {
          var roh = d.getUint16(bereichPos + k + bereich + (c - start) * 2);
          gid = roh ? (roh + delta) & 0xffff : 0;
        }
        if (gid) zeichen.set(c, gid);
      }
    }
    return { upm: upm, bbox: bbox, auf: auf, ab: ab, versal: versal, breiten: breiten, zeichen: zeichen, glyphen: glyphen };
  }

  /* ---------- Teil 2: PDF schreiben ---------- */

  function z(n) {
    // Zahl kurz und ohne Exponent schreiben
    if (!isFinite(n)) n = 0;
    var s = (Math.round(n * 1000) / 1000).toFixed(3);
    s = s.replace(/\.?0+$/, '');
    return s === '-0' ? '0' : s;
  }
  function hex4(n) {
    return ('0000' + n.toString(16)).slice(-4).toUpperCase();
  }
  function ascii(text) {
    var a = new Uint8Array(text.length);
    for (var i = 0; i < text.length; i++) a[i] = text.charCodeAt(i) & 0xff;
    return a;
  }
  function utf16hex(text) {
    var s = 'FEFF';
    for (var i = 0; i < text.length; i++) s += hex4(text.charCodeAt(i));
    return '<' + s + '>';
  }
  function packen(bytes) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve(null);
    try {
      var strom = new CompressionStream('deflate');
      var schreiber = strom.writable.getWriter();
      schreiber.write(bytes);
      schreiber.close();
      return new Response(strom.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
    } catch (fehler) {
      return Promise.resolve(null);
    }
  }
  function farbe(f) {
    return z(f[0] / 255) + ' ' + z(f[1] / 255) + ' ' + z(f[2] / 255);
  }

  function Pdf() {
    this.seiten = [];
    this.schriften = {};
    this.reihenfolge = [];
  }

  // name z. B. "400", bytes = TTF-Datei
  Pdf.prototype.schrift = function (name, bytes, psName) {
    this.schriften[name] = {
      kurz: 'F' + (this.reihenfolge.length + 1),
      psName: psName || 'Schrift' + name,
      bytes: bytes,
      info: liesSchrift(bytes),
      benutzt: new Map(),
    };
    this.reihenfolge.push(name);
  };

  Pdf.prototype.glyphe = function (name, code) {
    var s = this.schriften[name];
    return s.info.zeichen.get(code) || 0;
  };

  // Breite und Höhe in Punkt. Ursprung der Zeichenbefehle: oben links, y nach unten.
  Pdf.prototype.seite = function (breite, hoehe) {
    var seite = { b: breite, h: hoehe, ops: [] };
    this.seiten.push(seite);
    return new Seite(this, seite);
  };

  function Seite(pdf, daten) {
    this.pdf = pdf;
    this.d = daten;
  }

  function rundesRechteck(x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    if (r < 0.01) return z(x) + ' ' + z(y) + ' ' + z(w) + ' ' + z(h) + ' re';
    var k = 0.5523 * r;
    var teile = [
      z(x + r) + ' ' + z(y) + ' m',
      z(x + w - r) + ' ' + z(y) + ' l',
      z(x + w - r + k) + ' ' + z(y) + ' ' + z(x + w) + ' ' + z(y + r - k) + ' ' + z(x + w) + ' ' + z(y + r) + ' c',
      z(x + w) + ' ' + z(y + h - r) + ' l',
      z(x + w) + ' ' + z(y + h - r + k) + ' ' + z(x + w - r + k) + ' ' + z(y + h) + ' ' + z(x + w - r) + ' ' + z(y + h) + ' c',
      z(x + r) + ' ' + z(y + h) + ' l',
      z(x + r - k) + ' ' + z(y + h) + ' ' + z(x) + ' ' + z(y + h - r + k) + ' ' + z(x) + ' ' + z(y + h - r) + ' c',
      z(x) + ' ' + z(y + r) + ' l',
      z(x) + ' ' + z(y + r - k) + ' ' + z(x + r - k) + ' ' + z(y) + ' ' + z(x + r) + ' ' + z(y) + ' c',
      'h',
    ];
    return teile.join(' ');
  }

  Seite.prototype.flaeche = function (x, y, w, h, f, radius) {
    if (w <= 0 || h <= 0) return;
    this.d.ops.push(farbe(f) + ' rg ' + rundesRechteck(x, y, w, h, radius) + ' f');
  };

  Seite.prototype.rahmen = function (x, y, w, h, f, strich, radius) {
    if (w <= 0 || h <= 0 || strich <= 0) return;
    this.d.ops.push(farbe(f) + ' RG ' + z(strich) + ' w ' + rundesRechteck(x, y, w, h, radius) + ' S');
  };

  // befehle: [['M',x,y], ['L',x,y], ['C',x1,y1,x2,y2,x,y], ['Z']]
  Seite.prototype.pfad = function (befehle, art) {
    var teile = [];
    befehle.forEach(function (b) {
      if (b[0] === 'M') teile.push(z(b[1]) + ' ' + z(b[2]) + ' m');
      else if (b[0] === 'L') teile.push(z(b[1]) + ' ' + z(b[2]) + ' l');
      else if (b[0] === 'C') teile.push(z(b[1]) + ' ' + z(b[2]) + ' ' + z(b[3]) + ' ' + z(b[4]) + ' ' + z(b[5]) + ' ' + z(b[6]) + ' c');
      else if (b[0] === 'Z') teile.push('h');
    });
    if (!teile.length) return;
    var kopf = '';
    var ende = 'n';
    if (art.fuellung && art.strich) { kopf = farbe(art.fuellung) + ' rg ' + farbe(art.strich) + ' RG ' + z(art.breite || 1) + ' w 1 J 1 j '; ende = 'B'; }
    else if (art.fuellung) { kopf = farbe(art.fuellung) + ' rg '; ende = 'f'; }
    else if (art.strich) { kopf = farbe(art.strich) + ' RG ' + z(art.breite || 1) + ' w 1 J 1 j '; ende = 'S'; }
    this.d.ops.push(kopf + teile.join(' ') + ' ' + ende);
  };

  // zeichen: [{c: Unicode-Nummer, x: linke Kante in Punkt}], y = Grundlinie
  Seite.prototype.text = function (schriftName, groesse, f, y, zeichen) {
    var s = this.pdf.schriften[schriftName];
    if (!s || !zeichen.length) return;
    var info = s.info;
    var teile = [];
    var hexLauf = '';
    var erwartet = zeichen[0].x;
    for (var i = 0; i < zeichen.length; i++) {
      var gid = info.zeichen.get(zeichen[i].c) || 0;
      if (gid) s.benutzt.set(gid, zeichen[i].c);
      var abstand = Math.round(((erwartet - zeichen[i].x) / groesse) * 1000);
      if (i > 0 && abstand !== 0) {
        teile.push('<' + hexLauf + '>');
        teile.push(String(abstand));
        hexLauf = '';
        erwartet -= (abstand * groesse) / 1000; // tatsächliche Stiftposition nach dem Ausgleich
      }
      hexLauf += hex4(gid);
      erwartet += ((info.breiten[gid] || 0) * 1000 / info.upm) * groesse / 1000;
    }
    if (hexLauf) teile.push('<' + hexLauf + '>');
    this.d.ops.push(
      'BT ' + farbe(f) + ' rg /' + s.kurz + ' ' + z(groesse) + ' Tf 1 0 0 -1 ' + z(zeichen[0].x) + ' ' + z(y) + ' Tm [' + teile.join(' ') + '] TJ ET'
    );
  };

  Pdf.prototype.bauen = function (angaben) {
    var selbst = this;
    angaben = angaben || {};
    var benutzte = this.reihenfolge.filter(function (n) { return selbst.schriften[n].benutzt.size > 0; });
    // Nummern: 1 Katalog, 2 Seitenbaum, dann je Schrift 5, je Seite 2, zuletzt Info
    var nummer = 3;
    var schriftNr = {};
    benutzte.forEach(function (n) { schriftNr[n] = nummer; nummer += 5; });
    var seitenNr = this.seiten.map(function () { var n = nummer; nummer += 2; return n; });
    var infoNr = nummer;
    var gesamt = nummer;

    var objekte = new Array(gesamt + 1); // objekte[nr] = [Uint8Array, ...]
    function setze(nr, kopf, strom) {
      var teile = [ascii(nr + ' 0 obj\n' + kopf)];
      if (strom) { teile.push(ascii('\nstream\n')); teile.push(strom); teile.push(ascii('\nendstream')); }
      teile.push(ascii('\nendobj\n'));
      objekte[nr] = teile;
    }
    function stromObjekt(nr, bytes, zusatz) {
      return packen(bytes).then(function (gepackt) {
        if (gepackt) setze(nr, '<< /Length ' + gepackt.length + ' /Filter /FlateDecode' + (zusatz || '') + ' >>', gepackt);
        else setze(nr, '<< /Length ' + bytes.length + (zusatz || '') + ' >>', bytes);
      });
    }

    var arbeiten = [];
    setze(1, '<< /Type /Catalog /Pages 2 0 R /Lang (de-DE) >>');
    setze(2, '<< /Type /Pages /Count ' + this.seiten.length + ' /Kids [' + seitenNr.map(function (n) { return n + ' 0 R'; }).join(' ') + '] >>');

    benutzte.forEach(function (n) {
      var s = selbst.schriften[n];
      var nr = schriftNr[n];
      var info = s.info;
      var faktor = 1000 / info.upm;
      var name = '/' + s.psName;
      setze(nr, '<< /Type /Font /Subtype /Type0 /BaseFont ' + name + ' /Encoding /Identity-H /DescendantFonts [' + (nr + 1) + ' 0 R] /ToUnicode ' + (nr + 4) + ' 0 R >>');
      var breiten = info.breiten.map(function (b) { return Math.round(b * faktor); }).join(' ');
      setze(nr + 1, '<< /Type /Font /Subtype /CIDFontType2 /BaseFont ' + name + ' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ' + (nr + 2) + ' 0 R /DW 1000 /W [0 [' + breiten + ']] /CIDToGIDMap /Identity >>');
      setze(nr + 2, '<< /Type /FontDescriptor /FontName ' + name + ' /Flags 32 /FontBBox [' + info.bbox.map(function (b) { return Math.round(b * faktor); }).join(' ') + '] /ItalicAngle 0 /Ascent ' + Math.round(info.auf * faktor) + ' /Descent ' + Math.round(info.ab * faktor) + ' /CapHeight ' + Math.round(info.versal * faktor) + ' /StemV 80 /FontFile2 ' + (nr + 3) + ' 0 R >>');
      arbeiten.push(stromObjekt(nr + 3, s.bytes, ' /Length1 ' + s.bytes.length));
      var paare = [];
      s.benutzt.forEach(function (code, gid) { paare.push('<' + hex4(gid) + '> <' + hex4(code) + '>'); });
      var karte = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
      for (var i = 0; i < paare.length; i += 100) {
        var block = paare.slice(i, i + 100);
        karte += block.length + ' beginbfchar\n' + block.join('\n') + '\nendbfchar\n';
      }
      karte += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
      arbeiten.push(stromObjekt(nr + 4, ascii(karte)));
    });

    var schriftListe = benutzte.map(function (n) { return '/' + selbst.schriften[n].kurz + ' ' + schriftNr[n] + ' 0 R'; }).join(' ');
    this.seiten.forEach(function (seite, i) {
      var nr = seitenNr[i];
      setze(nr, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + z(seite.b) + ' ' + z(seite.h) + '] /Resources << /Font << ' + schriftListe + ' >> >> /Contents ' + (nr + 1) + ' 0 R >>');
      var inhalt = '1 0 0 -1 0 ' + z(seite.h) + ' cm\n' + seite.ops.join('\n');
      arbeiten.push(stromObjekt(nr + 1, ascii(inhalt)));
    });

    var jetzt = angaben.datum || new Date();
    function zwei(n) { return ('0' + n).slice(-2); }
    var stempel = 'D:' + jetzt.getFullYear() + zwei(jetzt.getMonth() + 1) + zwei(jetzt.getDate()) + zwei(jetzt.getHours()) + zwei(jetzt.getMinutes()) + zwei(jetzt.getSeconds());
    setze(infoNr, '<< /Title ' + utf16hex(angaben.titel || 'Dokument') + ' /Author ' + utf16hex(angaben.autor || 'Kniff.') + ' /Producer (Kniff Formulare) /CreationDate (' + stempel + ') >>');

    return Promise.all(arbeiten).then(function () {
      var teile = [ascii('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n')];
      var stelle = teile[0].length;
      var stellen = new Array(gesamt + 1);
      for (var nr = 1; nr <= gesamt; nr++) {
        stellen[nr] = stelle;
        objekte[nr].forEach(function (t) { teile.push(t); stelle += t.length; });
      }
      var xref = 'xref\n0 ' + (gesamt + 1) + '\n0000000000 65535 f \n';
      for (var n2 = 1; n2 <= gesamt; n2++) xref += ('0000000000' + stellen[n2]).slice(-10) + ' 00000 n \n';
      xref += 'trailer\n<< /Size ' + (gesamt + 1) + ' /Root 1 0 R /Info ' + infoNr + ' 0 R >>\nstartxref\n' + stelle + '\n%%EOF\n';
      teile.push(ascii(xref));
      var laenge = teile.reduce(function (sum, t) { return sum + t.length; }, 0);
      var aus = new Uint8Array(laenge);
      var pos = 0;
      teile.forEach(function (t) { aus.set(t, pos); pos += t.length; });
      return aus;
    });
  };

  KF.Pdf = Pdf;
  KF.liesSchrift = liesSchrift;
})();
