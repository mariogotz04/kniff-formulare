/* Kniff Formulare – Seiten aus dem Browser ins PDF übertragen
   Liest die fertig gesetzten Seiten (.blatt) aus: jedes Zeichen mit seiner Position,
   dazu Flächen, Linien und Zeichnungen (SVG). So sieht das PDF aus wie die Vorschau. */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});

  var SEITE_B = 595.2756; // A4 in Punkt
  var SEITE_H = 841.8898;
  var STAERKEN = [400, 500, 600, 700];
  var DATEIEN = { 400: 'Outfit-Regular.ttf', 500: 'Outfit-Medium.ttf', 600: 'Outfit-SemiBold.ttf', 700: 'Outfit-Bold.ttf' };
  var PS_NAMEN = { 400: 'Outfit-Regular', 500: 'Outfit-Medium', 600: 'Outfit-SemiBold', 700: 'Outfit-Bold' };
  var schriftBytes = null;

  function ladeSchriften() {
    if (schriftBytes) return Promise.resolve(schriftBytes);
    return Promise.all(STAERKEN.map(function (s) {
      return fetch('schrift/' + DATEIEN[s]).then(function (a) {
        if (!a.ok) throw new Error('Schrift nicht geladen: ' + DATEIEN[s]);
        return a.arrayBuffer();
      }).then(function (b) { return [s, new Uint8Array(b)]; });
    })).then(function (liste) {
      schriftBytes = {};
      liste.forEach(function (e) { schriftBytes[e[0]] = e[1]; });
      return schriftBytes;
    });
  }

  function farbeLesen(text) {
    // "rgb(r, g, b)" oder "rgba(r, g, b, a)" → [r, g, b, a]
    var m = /rgba?\(([^)]+)\)/.exec(text || '');
    if (!m) return null;
    var t = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    if (t.length < 3) return null;
    var a = t.length > 3 ? t[3] : 1;
    if (a <= 0) return null;
    // Halbdurchsichtiges auf Weiß mischen
    return [t[0] * a + 255 * (1 - a), t[1] * a + 255 * (1 - a), t[2] * a + 255 * (1 - a)];
  }

  function naechsteStaerke(wert) {
    var n = parseInt(wert, 10) || 400;
    var beste = 400;
    STAERKEN.forEach(function (s) { if (Math.abs(s - n) < Math.abs(beste - n)) beste = s; });
    return beste;
  }

  // Abstand Oberkante der Textzeile → Grundlinie, als Anteil der Schriftgröße
  var grundlinie = {};
  function grundlinienAnteil(staerke) {
    if (grundlinie[staerke]) return grundlinie[staerke];
    var probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;font-family:Outfit,sans-serif;font-size:100px;line-height:normal;white-space:nowrap;font-weight:' + staerke;
    var text = document.createElement('span');
    text.textContent = 'Hg';
    var marke = document.createElement('span');
    marke.style.cssText = 'display:inline-block;width:1px;height:1px;vertical-align:baseline';
    probe.appendChild(text);
    probe.appendChild(marke);
    document.body.appendChild(probe);
    var oben = text.getClientRects()[0].top;
    var unten = marke.getBoundingClientRect().bottom;
    document.body.removeChild(probe);
    var anteil = (unten - oben) / 100;
    if (!(anteil > 0.5 && anteil < 1.5)) anteil = 1;
    grundlinie[staerke] = anteil;
    return anteil;
  }

  // Unsichtbare Zeichenfläche zum Vermessen von Text, mit derselben Schrift wie auf der Seite
  var messFlaeche = null;
  function messer(cs, groessePx) {
    if (!messFlaeche) messFlaeche = document.createElement('canvas').getContext('2d');
    messFlaeche.font = (cs.fontStyle || 'normal') + ' ' + (cs.fontWeight || '400') + ' ' + groessePx + 'px ' + (cs.fontFamily || 'Outfit, sans-serif');
    try { messFlaeche.fontKerning = 'normal'; } catch (fehler) { /* ältere Browser: Standard ist mit Kerning */ }
    return messFlaeche;
  }

  /* SVG-Pfad (d="…") in einfache Befehle zerlegen. Kann M L H V C Q Z, groß und klein. */
  function pfadLesen(d) {
    var teile = (d || '').match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [];
    var aus = [];
    var i = 0, x = 0, y = 0, sx = 0, sy = 0, befehl = '';
    function zahl() { return parseFloat(teile[i++]); }
    while (i < teile.length) {
      if (/[a-zA-Z]/.test(teile[i])) befehl = teile[i++];
      var rel = befehl === befehl.toLowerCase();
      var b = befehl.toUpperCase();
      if (b === 'Z') { aus.push(['Z']); x = sx; y = sy; continue; }
      if (i >= teile.length) break;
      if (b === 'M') {
        var mx = zahl(), my = zahl();
        x = rel ? x + mx : mx; y = rel ? y + my : my; sx = x; sy = y;
        aus.push(['M', x, y]);
        befehl = rel ? 'l' : 'L';
      } else if (b === 'L') {
        var lx = zahl(), ly = zahl();
        x = rel ? x + lx : lx; y = rel ? y + ly : ly;
        aus.push(['L', x, y]);
      } else if (b === 'H') {
        var hx = zahl(); x = rel ? x + hx : hx; aus.push(['L', x, y]);
      } else if (b === 'V') {
        var vy = zahl(); y = rel ? y + vy : vy; aus.push(['L', x, y]);
      } else if (b === 'C') {
        var c = [zahl(), zahl(), zahl(), zahl(), zahl(), zahl()];
        if (rel) c = [c[0] + x, c[1] + y, c[2] + x, c[3] + y, c[4] + x, c[5] + y];
        aus.push(['C', c[0], c[1], c[2], c[3], c[4], c[5]]);
        x = c[4]; y = c[5];
      } else if (b === 'Q') {
        var q = [zahl(), zahl(), zahl(), zahl()];
        if (rel) q = [q[0] + x, q[1] + y, q[2] + x, q[3] + y];
        // Quadratische Kurve in kubische umrechnen
        aus.push(['C', x + (2 / 3) * (q[0] - x), y + (2 / 3) * (q[1] - y), q[2] + (2 / 3) * (q[0] - q[2]), q[3] + (2 / 3) * (q[1] - q[3]), q[2], q[3]]);
        x = q[2]; y = q[3];
      } else {
        i++; // unbekannter Befehl: Wert überspringen
      }
    }
    return aus;
  }

  function hexFarbe(text) {
    if (!text || text === 'none') return null;
    var m = /^#([0-9a-f]{6})$/i.exec(text.trim());
    if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
    return farbeLesen(text);
  }

  function seiteUebertragen(pdfSeite, blatt, warnungen) {
    var rahmenBlatt = blatt.getBoundingClientRect();
    var k = SEITE_B / rahmenBlatt.width; // Punkt pro Bildschirm-Pixel
    function px(v) { return v * k; }
    function X(v) { return (v - rahmenBlatt.left) * k; }
    function Y(v) { return (v - rahmenBlatt.top) * k; }
    var bereich = document.createRange();

    function zeichnung(svg) {
      var r = svg.getBoundingClientRect();
      var vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(parseFloat);
      if (vb.length !== 4 || !vb[2] || !vb[3] || !r.width) return;
      var fx = r.width / vb[2], fy = r.height / vb[3];
      function tx(v) { return X(r.left + (v - vb[0]) * fx); }
      function ty(v) { return Y(r.top + (v - vb[1]) * fy); }
      Array.prototype.forEach.call(svg.querySelectorAll('path'), function (p) {
        var befehle = pfadLesen(p.getAttribute('d')).map(function (b) {
          if (b[0] === 'M' || b[0] === 'L') return [b[0], tx(b[1]), ty(b[2])];
          if (b[0] === 'C') return ['C', tx(b[1]), ty(b[2]), tx(b[3]), ty(b[4]), tx(b[5]), ty(b[6])];
          return b;
        });
        var fuellung = p.hasAttribute('fill') ? hexFarbe(p.getAttribute('fill')) : [0, 0, 0];
        var strich = hexFarbe(p.getAttribute('stroke'));
        var breite = parseFloat(p.getAttribute('stroke-width') || '1') * fx * k;
        pdfSeite.pfad(befehle, { fuellung: fuellung, strich: strich, breite: breite });
      });
    }

    function kasten(el, cs) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      // Bildschirm-Pixel pro Layout-Pixel (die Seite kann verkleinert dargestellt sein)
      var massstab = rahmenBlatt.width / blatt.offsetWidth;
      var roh = cs.borderTopLeftRadius || '0';
      var radius = roh.indexOf('%') >= 0 ? (parseFloat(roh) / 100) * Math.min(r.width, r.height) : (parseFloat(roh) || 0) * massstab;
      var radiusPt = px(radius);
      var grund = farbeLesen(cs.backgroundColor);
      if (grund) pdfSeite.flaeche(X(r.left), Y(r.top), px(r.width), px(r.height), grund, radiusPt);
      var seiten = ['Top', 'Right', 'Bottom', 'Left'].map(function (s) {
        var breite = parseFloat(cs['border' + s + 'Width']) || 0;
        var stil = cs['border' + s + 'Style'];
        var f = breite > 0 && stil !== 'none' && stil !== 'hidden' ? farbeLesen(cs['border' + s + 'Color']) : null;
        return { b: breite * massstab, f: f };
      });
      var alle = seiten.every(function (s) { return s.f && Math.abs(s.b - seiten[0].b) < 0.01; });
      if (alle && radius > 0) {
        var b = seiten[0].b;
        pdfSeite.rahmen(X(r.left + b / 2), Y(r.top + b / 2), px(r.width - b), px(r.height - b), seiten[0].f, px(b), Math.max(0, radiusPt - px(b) / 2));
        return;
      }
      if (seiten[0].f) pdfSeite.flaeche(X(r.left), Y(r.top), px(r.width), px(seiten[0].b), seiten[0].f);
      if (seiten[2].f) pdfSeite.flaeche(X(r.left), Y(r.bottom - seiten[2].b), px(r.width), px(seiten[2].b), seiten[2].f);
      if (seiten[3].f) pdfSeite.flaeche(X(r.left), Y(r.top), px(seiten[3].b), px(r.height), seiten[3].f);
      if (seiten[1].f) pdfSeite.flaeche(X(r.right - seiten[1].b), Y(r.top), px(seiten[1].b), px(r.height), seiten[1].f);
    }

    /* Text: Der Browser sagt, welches Zeichen in welcher Zeile steht und wo die Zeile anfängt.
       Die Abstände in der Zeile werden mit derselben Schrift nachgemessen (mit Kerning), denn
       Safari rundet die Position einzelner Zeichen auf ganze Pixel, und das sähe im PDF unruhig aus. */
    function textKnoten(knoten, cs) {
      var inhalt = knoten.data;
      if (!inhalt || !/\S/.test(inhalt)) return;
      var groessePx = parseFloat(cs.fontSize) || 14;
      var massstab = rahmenBlatt.width / blatt.offsetWidth;
      var groesse = px(groessePx * massstab);
      var staerke = naechsteStaerke(cs.fontWeight);
      var f = farbeLesen(cs.color) || [0, 0, 0];
      var anteil = grundlinienAnteil(staerke);
      var sperrung = parseFloat(cs.letterSpacing) || 0;

      // 1. Zeichen einsammeln und nach Zeilen ordnen
      var zeilen = [], zeile = null, luecke = false;
      for (var i = 0; i < inhalt.length; i++) {
        var code = inhalt.charCodeAt(i);
        if (code === 0xad) continue;
        if (/[ \t\n\r\f]/.test(inhalt[i])) { luecke = true; continue; }
        var paar = code >= 0xd800 && code <= 0xdbff && i + 1 < inhalt.length;
        bereich.setStart(knoten, i);
        bereich.setEnd(knoten, i + (paar ? 2 : 1));
        var rs = bereich.getClientRects();
        var r = rs.length ? rs[0] : null;
        var zeichen = paar ? inhalt.substr(i, 2) : inhalt[i];
        if (paar) i++;
        if (!r || (!r.width && !r.height)) continue;
        if (zeile && (Math.abs(r.top - zeile.oben) > 0.5 || r.left < zeile.rechts - groessePx * massstab)) zeile = null;
        if (!zeile) { zeile = { oben: r.top, links: r.left, rechts: r.left, text: '', z: [], n: 0, vorLuecke: luecke }; zeilen.push(zeile); luecke = false; }
        // Leerzeichen als echtes (unsichtbares) Zeichen mitschreiben, damit Suchen und Kopieren im PDF klappen
        if (luecke) { zeile.z.push({ c: 32, ab: zeile.text.length, n: zeile.n++, alt: zeile.rechts, leer: true }); zeile.text += ' '; }
        luecke = false;
        var c = paar ? -1 : code;
        if (c === 0xa0 && !pdfSeite.pdf.glyphe(String(staerke), c)) c = 32;
        if (c < 0 || !pdfSeite.pdf.glyphe(String(staerke), c)) warnungen.zeichen[zeichen] = true;
        zeile.z.push({ c: c, ab: zeile.text.length, n: zeile.n++, alt: r.left, lang: zeichen.length });
        zeile.text += zeichen;
        zeile.rechts = r.right;
      }
      if (!zeilen.length) return;

      // 2. Genaue Zeilenkästen: Für den ganzen Textknoten liefert auch Safari ungerundete Werte
      bereich.selectNodeContents(knoten);
      var kisten = Array.prototype.filter.call(bereich.getClientRects(), function (q) { return q.width > 0.01; });
      if (kisten.length !== zeilen.length) kisten = null;

      // 3. Abstände in der Zeile nachmessen
      var mess = messer(cs, groessePx);
      var einzeln = {};
      function breite(text) { return mess.measureText(text).width; }
      function allein(zeichen) { return einzeln[zeichen] !== undefined ? einzeln[zeichen] : (einzeln[zeichen] = breite(zeichen)); }
      var leerBreite = (allein(' ') + sperrung) * massstab;
      zeilen.forEach(function (z, n) {
        var links = z.links, oben = z.oben, genau = false;
        if (kisten && Math.abs(kisten[n].top - z.oben) < 1.01) {
          var versatz = z.links - kisten[n].left;
          if (Math.abs(versatz) < 1.01) { genau = true; links = kisten[n].left; oben = kisten[n].top; }
          else if (z.vorLuecke && Math.abs(versatz - leerBreite) < 1.01) {
            // Der Knoten beginnt in dieser Zeile mit einem sichtbaren Leerzeichen (z. B. nach fettem Text)
            genau = true; links = kisten[n].left + leerBreite; oben = kisten[n].top;
          }
        }
        var passt = true;
        z.z.forEach(function (g) {
          // Bis einschließlich dieses Zeichens messen und seine eigene Breite abziehen:
          // So steckt auch das Kerning zum Zeichen davor in der Position.
          var bis = z.text.slice(0, g.ab + (g.lang || 1));
          g.x = links + (breite(bis) - allein(z.text.substr(g.ab, g.lang || 1)) + g.n * sperrung) * massstab;
          var d = Math.abs(g.x - g.alt);
          if (!g.leer) { if (d > warnungen.mess.max) warnungen.mess.max = d; if (d > 1.3) passt = false; }
        });
        warnungen.mess.zeilen++;
        if (!genau) warnungen.mess.ungenau++;
        // Weicht die Messung von dem ab, was der Browser gesetzt hat, gelten dessen Positionen
        if (!passt) warnungen.mess.zurueck++;
        if ((!passt || !genau) && warnungen.mess.liste.length < 8) warnungen.mess.liste.push([z.text.slice(0, 28), genau ? 'g' : 'u' + (kisten ? kisten.length : 0) + '/' + zeilen.length, z.z.map(function (g) { return Math.round((g.x - g.alt) * 10) / 10; }).slice(0, 30).join(' '), sperrung, groessePx]);
        var punkte = z.z.filter(function (g) { return g.c >= 0; }).map(function (g) { return { c: g.c, x: X(passt ? g.x : g.alt) }; });
        if (punkte.length) pdfSeite.text(String(staerke), groesse, f, Y(oben) + anteil * groesse, punkte);
      });
    }

    function besuche(el) {
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      if (el.namespaceURI === 'http://www.w3.org/2000/svg') {
        if (el.tagName.toLowerCase() === 'svg') zeichnung(el);
        return;
      }
      kasten(el, cs);
      for (var kind = el.firstChild; kind; kind = kind.nextSibling) {
        if (kind.nodeType === 3) textKnoten(kind, cs);
        else if (kind.nodeType === 1) besuche(kind);
      }
    }
    besuche(blatt);
  }

  /* blaetter: Liste der .blatt-Elemente. Gibt {bytes, warnungen} zurück. */
  KF.pdfAusSeiten = function (blaetter, angaben) {
    return ladeSchriften().then(function (bytes) {
      var pdf = new KF.Pdf();
      STAERKEN.forEach(function (s) { pdf.schrift(String(s), bytes[s], PS_NAMEN[s]); });
      var warnungen = { zeichen: {}, mess: { max: 0, zeilen: 0, ungenau: 0, zurueck: 0, liste: [] } };
      Array.prototype.forEach.call(blaetter, function (blatt) {
        seiteUebertragen(pdf.seite(SEITE_B, SEITE_H), blatt, warnungen);
      });
      return pdf.bauen(angaben).then(function (aus) {
        warnungen.mess.max = Math.round(warnungen.mess.max * 100) / 100;
        return { bytes: aus, fehlendeZeichen: Object.keys(warnungen.zeichen), messung: warnungen.mess };
      });
    });
  };
  KF.ladeSchriften = ladeSchriften;
})();
