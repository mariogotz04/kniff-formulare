/* Kniff Formulare – die sechs Vorlagen
   Jede Vorlage macht aus den Daten eines Dokuments eine Beschreibung für den Seitensatz:
   Kopfzeile, Anschrift, Angaben, Blöcke (HTML), Fuß, Dateiname, Hinweise.
   Preise stehen hier nicht drin, die kommen aus den Einstellungen oder dem Dokument. */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});
  var H = KF.hilfe;
  var e = H.e;

  var TYPEN = {
    kicheck: { name: 'KI-Check', lang: 'KI-Check: Ergebnis', kuerzel: 'K', text: 'Eine Seite nach dem Gratis-Gespräch' },
    angebot: { name: 'Angebot', lang: 'Angebot', kuerzel: 'A', text: 'Festpreis, Leistung, Bedingungen' },
    referenz: { name: 'Referenz-Vereinbarung', lang: 'Referenz-Vereinbarung', kuerzel: 'V', text: 'Gegenleistung der ersten Betriebe' },
    uebergabe: { name: 'Übergabeprotokoll', lang: 'Übergabeprotokoll', kuerzel: 'U', text: 'Starttag, Garantie, Checkliste' },
    rechnung: { name: 'Rechnung', lang: 'Rechnung', kuerzel: 'R', text: 'Festpreis, Monat, Anzahlung' },
    erinnerung: { name: 'Zahlungserinnerung', lang: 'Zahlungserinnerung', kuerzel: 'R', text: 'Freundlich nachhaken' },
  };
  var FRISTEN = { angebotTage: 14, zahlungTage: 14, festpreisTage: 7, erinnerungTage: 7, garantieTage: 30, nachbesserungTage: 14, mindestMonate: 3 };

  /* ---------- Bausteine für Blöcke ---------- */

  function absatz(text, klasse) {
    return text ? '<p class="b-absatz ' + (klasse || '') + '">' + H.zeilen(text) + '</p>' : '';
  }
  function titel(h1, unter) {
    return ['<div class="b-akzent" data-halten></div>', '<h1 class="b-h1" data-halten>' + e(h1) + '</h1>', unter ? '<p class="b-untertitel">' + e(unter) + '</p>' : ''];
  }
  function h2(text) { return '<h2 class="b-h2" data-halten>' + e(text) + '</h2>'; }
  function h3(text) { return '<h3 class="b-h3" data-halten>' + e(H.gross(text)) + '</h3>'; }
  function punkt(text, leer) {
    return '<div class="b-punkt-zeile' + (leer ? ' b-aus' : '') + '"><span class="b-punkt' + (leer ? ' b-leer' : '') + '"></span><span>' + e(text) + '</span></div>';
  }
  function postenKopf(mitte) {
    return '<div class="b-posten-kopf" data-halten><span class="nr">NR.</span><span class="mitte">' + e(H.gross(mitte)) + '</span><span class="betrag">BETRAG</span></div>';
  }
  function posten(nr, p, klasse) {
    return '<div class="b-posten ' + (klasse || '') + '"><span class="nr">' + e(nr) + '</span><div class="mitte"><div class="titel">' + e(p.titel) + '</div>' +
      (p.text ? '<div class="klein">' + H.zeilen(p.text) + '</div>' : '') + '</div><span class="betrag">' + e(p.betragText) + '</span></div>';
  }
  function summe(label, wert, klein, gesamt) {
    return '<div class="b-summe' + (gesamt ? ' b-gesamt' : '') + '"><span>' + e(label) + (klein ? '<br><span class="klein">' + e(klein) + '</span>' : '') + '</span><span class="w">' + e(wert) + '</span></div>';
  }
  function regel(nr, fett, text) {
    return '<div class="b-regel"><span class="nr">' + nr + '</span><span><span class="fett">' + e(fett) + '</span> ' + e(text) + '</span></div>';
  }
  function haken(text, an) {
    var bild = an ? '<svg viewBox="0 0 12 12"><path fill="none" stroke="#0B0B0C" stroke-width="1.8" d="M2.2 6.4 L5 9.2 L10 3.2"/></svg>' : '';
    return '<div class="b-haken-zeile"><span class="b-box">' + bild + '</span><span>' + e(text) + '</span></div>';
  }
  function unterschriftBild(u) {
    if (!u || !u.striche || !u.striche.length) return '';
    var d = u.striche.map(function (strich) {
      return strich.map(function (p, i) { return (i ? 'L' : 'M') + (Math.round(p[0] * 10) / 10) + ' ' + (Math.round(p[1] * 10) / 10); }).join(' ') +
        (strich.length === 1 ? ' L' + (Math.round(strich[0][0] * 10) / 10 + 0.1) + ' ' + (Math.round(strich[0][1] * 10) / 10) : '');
    }).join(' ');
    return '<svg viewBox="0 0 300 100"><path fill="none" stroke="#0B0B0C" stroke-width="2" d="' + d + '"/></svg>';
  }
  // feld: {bild: SVG der Unterschrift oder '', ort: "Passau, 15.02.2027" oder '', wer: Name unter der Linie}
  function unterschriften(links, rechts) {
    function feld(f) {
      var zeile = f.bild && f.ort ? f.ort + ' · Unterschrift ' + f.wer : 'Ort, Datum · Unterschrift ' + f.wer;
      return '<div class="b-unterschrift"><div class="feld">' + (f.bild || '') + '</div><div class="unter">' + e(zeile) + '</div></div>';
    }
    return '<div class="b-unterschriften" data-halten>' + feld(links) + feld(rechts) + '</div>';
  }
  function unterschriftenBlock(dok, a, meine, ortMeiner, datumMeiner) {
    var kunde = unterschriftBild(dok.unterschriftKunde);
    var ich = unterschriftBild(dok.mitMeiner ? meine : null);
    return unterschriften(
      { bild: kunde, ort: kunde ? ortDatum(dok.ortKunde, dok.unterschriftAm) : '', wer: betrieb(dok) },
      { bild: ich, ort: ich ? ortDatum(ortMeiner, datumMeiner) : '', wer: (a.name ? a.name + ' · ' : '') + (a.firma || 'Kniff.') }
    );
  }
  function schluss(text) {
    var ohne = text.replace(/\.$/, '');
    return '<p class="b-schluss" data-wenn-platz>' + e(ohne) + '<span class="punkt">.</span></p>';
  }

  /* ---------- Gemeinsames ---------- */

  function absender(einst) { return (einst && einst.absender) || {}; }
  function fristen(einst) {
    var f = {};
    var eigene = (einst && einst.fristen) || {};
    Object.keys(FRISTEN).forEach(function (k) { f[k] = typeof eigene[k] === 'number' ? eigene[k] : FRISTEN[k]; });
    return f;
  }
  // pflicht: Auf der Rechnung muss die Steuernummer stehen. Fehlt sie, steht das sichtbar im Blatt.
  function fussVoll(a, pflicht) {
    var eins = ['<span class="fett">' + e(a.firma || 'Kniff.') + '</span> · ' + e(a.zusatz || 'KI für Betriebe'), e(a.name || ''), e([a.strasse, a.ort].filter(Boolean).join(' · '))];
    var zwei = [a.telefon ? 'Tel. ' + e(a.telefon) : '', e(a.email || ''), e(a.web || '')];
    var drei = [a.iban ? 'IBAN ' + e(a.iban) : '', a.steuernummer ? 'Steuernummer ' + e(a.steuernummer) : (pflicht ? fehlt('Steuernummer fehlt') : ''), e(a.impressum || '')];
    return [eins, zwei, drei].map(function (s) { return s.filter(Boolean).join('<br>'); });
  }
  function fussKurz(a) {
    var eins = ['<span class="fett">' + e(a.firma || 'Kniff.') + '</span> · ' + e(a.zusatz || 'KI für Betriebe'), e(a.name || '')];
    var zwei = [a.telefon ? 'Tel. ' + e(a.telefon) : '', e(a.email || '')];
    var drei = [e(a.web || ''), e(a.impressum || '')];
    return [eins, zwei, drei].map(function (s) { return s.filter(Boolean).join('<br>'); });
  }
  function anschrift(dok, a) {
    var k = dok.kunde || {};
    var zeilen = [k.betrieb, k.name, k.strasse, k.ort].filter(function (z) { return z && String(z).trim(); });
    if (!zeilen.length) zeilen = ['Betrieb'];
    return { absender: [a.firma || 'Kniff.', a.name, a.strasse, a.ort].filter(Boolean).join(' · '), zeilen: zeilen };
  }
  function anrede(dok) {
    if (dok.anrede && dok.anrede.trim()) return dok.anrede.trim();
    var v = dok.kunde && dok.kunde.vorname ? dok.kunde.vorname.trim() : '';
    return v ? 'Servus ' + v + ',' : 'Servus,';
  }
  function betrieb(dok) { return (dok.kunde && dok.kunde.betrieb && dok.kunde.betrieb.trim()) || 'Betrieb'; }
  // Für die Kopfzeile der Folgeseiten: Ein sehr langer Name bräche sonst neben dem Logo um
  function betriebKurz(dok) {
    var name = betrieb(dok);
    return name.length > 42 ? name.slice(0, 40).trim() + '…' : name;
  }
  function datei(dok, name) {
    return H.dateiname((dok.nummer || TYPEN[dok.typ].kuerzel) + ' ' + betrieb(dok) + ' – ' + name) + '.pdf';
  }
  function fehlt(text) { return '<span class="b-fehlt">' + e(text) + '</span>'; }
  function hinweisAbsender(a, hinweise, mitBank, mitSteuer) {
    if (!a.name || !a.strasse || !a.ort) hinweise.push('Dein Name oder deine Anschrift fehlt. Trag sie in den Einstellungen ein.');
    if (mitSteuer && !a.steuernummer) hinweise.push('Steuernummer fehlt. Ohne sie darf die Rechnung nicht raus.');
    if (mitBank && !a.iban) hinweise.push('IBAN fehlt. Der Betrieb weiß sonst nicht, wohin er überweisen soll.');
  }
  var STEUERHINWEIS = 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.';
  var NB = '\u00a0';
  function unlesbar(liste, hinweise) {
    liste.forEach(function (wert) {
      if (!H.geldLesbar(wert)) hinweise.push('Der Betrag „' + String(wert).trim() + '“ lässt sich nicht lesen und zählt als 0. Schreib ihn als Zahl, z. B. 1.250,00.');
    });
  }

  /* Summen eines Angebots in Cent */
  function angebotSummen(dok) {
    var einmalig = (dok.einmalig || []).filter(function (p) { return p.titel || H.cent(p.betrag); });
    var monatlich = (dok.monatlich || []).filter(function (p) { return p.titel || H.cent(p.betrag); });
    var voll = einmalig.reduce(function (s, p) { return s + H.cent(p.betrag); }, 0);
    // Bis zu zwei Nachlässe (z. B. Stufe beim Anfrage-Assistenten und „erste Projekte“ bei der Web-App), zusammen nie mehr als die Summe
    var rest = voll;
    var nachlaesse = [dok.nachlass, dok.nachlass2].filter(function (n) { return n && n.aktiv; }).map(function (n) {
      var cent = Math.min(Math.abs(H.cent(n.betrag)), rest);
      rest -= cent;
      return { titel: n.titel, text: n.text, cent: cent };
    }).filter(function (n) { return n.cent > 0; });
    var nachlass = voll - rest;
    var monat = monatlich.reduce(function (s, p) { return s + H.cent(p.betrag); }, 0);
    // Der Einstiegspreis ersetzt die Betreuung (bei mehreren Betreuungen die des Anfrage-Assistenten). Andere Monatsposten laufen voll mit.
    var einstiegNr = 0;
    monatlich.forEach(function (p, i) { if (p.titel === 'Betreuung Anfrage-Assistent') einstiegNr = i; });
    if (!monatlich.some(function (p) { return p.titel === 'Betreuung Anfrage-Assistent'; })) {
      monatlich.some(function (p, i) { if (p.titel === 'Betreuung') { einstiegNr = i; return true; } return false; });
    }
    var einstiegBasis = monatlich.length ? H.cent(monatlich[einstiegNr].betrag) : 0;
    return { einmalig: einmalig, monatlich: monatlich, voll: voll, nachlaesse: nachlaesse, nachlass: nachlass, fest: voll - nachlass, monat: monat, einstiegNr: einstiegNr, einstiegBasis: einstiegBasis, monatRest: monat - einstiegBasis };
  }
  KF.angebotSummen = angebotSummen;

  /* ---------- 1. Angebot ---------- */

  function angebot(dok, einst, meine) {
    var a = absender(einst);
    var f = fristen(einst);
    var s = angebotSummen(dok);
    var hinweise = [];
    hinweisAbsender(a, hinweise, false);
    var preisWort = dok.preisWort || 'Festpreis';
    var artikel = preisWort === 'Einrichtung' ? 'die Einrichtung' : 'den Festpreis';
    var bloecke = titel('Angebot', dok.betreff || '');
    bloecke.push(absatz(anrede(dok), 'b-luft'));
    bloecke.push(absatz(dok.einleitung));

    var nr = 0;
    if (s.einmalig.length) {
      bloecke.push(postenKopf('Einmalig'));
      s.einmalig.forEach(function (p) { nr++; bloecke.push(posten(nr, { titel: p.titel, text: p.text, betragText: H.euro(p.betrag) })); });
      s.nachlaesse.forEach(function (n) { bloecke.push(posten('', { titel: n.titel || 'Nachlass', text: n.text, betragText: H.euroAusCent(-n.cent) }, 'b-nachlass')); });
      bloecke.push(summe(preisWort + ' für dich', H.euroAusCent(s.fest), '', true));
    }
    if (s.monatlich.length) {
      bloecke.push(postenKopf('Jeden Monat'));
      s.monatlich.forEach(function (p) { nr++; bloecke.push(posten(nr, { titel: p.titel, text: p.text, betragText: H.euro(p.betrag) })); });
      if (s.monatlich.length > 1) bloecke.push(summe('Im Monat zusammen', H.euroAusCent(s.monat), '', true));
    }
    if (!s.einmalig.length && !s.monatlich.length) hinweise.push('Das Angebot hat noch keine Position.');
    unlesbar((dok.einmalig || []).concat(dok.monatlich || []).map(function (p) { return p.betrag; })
      .concat([dok.nachlass, dok.nachlass2].filter(function (n) { return n && n.aktiv; }).map(function (n) { return n.betrag; }))
      .concat(dok.einstieg && dok.einstieg.aktiv ? [dok.einstieg.preis] : []), hinweise);
    // „Erste Projekte“: bis zum eingestellten Anteil, höchstens der eingestellte Betrag
    var ersteProjekte = s.nachlaesse.filter(function (n) { return n.titel === KF.dokumente.titelErsteProjekte; })[0];
    if (ersteProjekte && einst.bausteine && einst.bausteine.erstesProjekt) {
      var grenze = KF.dokumente.ersteProjekteGrenze(dok, einst);
      if (ersteProjekte.cent > grenze) hinweise.push('Der Nachlass für erste Projekte ist höher als deine Grenze (' + H.euroAusCent(grenze) + ' bei diesem Festpreis).');
    }

    var st = dok.einstieg && dok.einstieg.aktiv ? dok.einstieg : null;
    var zusammen = '';
    if (s.monatlich.length && st) {
      var gratis = parseInt(st.gratisMonate, 10) || 0;
      var monate = parseInt(st.monate, 10) || 0;
      var preis = H.cent(st.preis);
      var teil = [];
      if (gratis) teil.push((gratis === 1 ? 'Der erste Monat ist' : 'Die ersten ' + gratis + ' Monate sind') + ' gratis.');
      if (s.monatRest > 0) {
        // Neben der Betreuung mit Einstiegspreis laufen weitere Monatsposten voll mit
        var wofuer = 'Für „' + s.monatlich[s.einstiegNr].titel + '“ gilt: ';
        teil.push((gratis ? 'Danach zahlst du dafür ' : 'Du zahlst dafür ') + monate + ' Monate lang je ' + H.euroAusCent(preis) + ' statt ' + H.euroAusCent(s.einstiegBasis) + '.');
        zusammen = wofuer + teil.join(' ') + ' Mit den übrigen Monatsposten sind das in den ersten ' + (gratis + monate) + ' Monaten zusammen ' +
          H.euroAusCent(s.fest + monate * preis + (gratis + monate) * s.monatRest) +
          ' (' + (s.fest ? H.euroAusCent(s.fest) + ' + ' : '') + monate + ' × ' + H.euroAusCent(preis) + ' + ' + (gratis + monate) + ' × ' + H.euroAusCent(s.monatRest) + '). Danach ' + H.euroAusCent(s.monat) + ' im Monat.';
      } else {
        teil.push((gratis ? 'Danach zahlst du ' : 'Du zahlst ') + monate + ' Monate lang je ' + H.euroAusCent(preis) + ' statt ' + H.euroAusCent(s.monat) + '.');
        zusammen = teil.join(' ') + ' In den ersten ' + (gratis + monate) + ' Monaten sind das zusammen ' + H.euroAusCent(s.fest + monate * preis) +
          ' (' + (s.fest ? H.euroAusCent(s.fest) + ' + ' : '') + monate + ' × ' + H.euroAusCent(preis) + '). Danach ' + H.euroAusCent(s.monat) + ' im Monat.';
      }
    } else if (s.monatlich.length) {
      zusammen = 'Läuft die Betreuung ein Jahr, zahlst du im ersten Jahr zusammen ' + H.euroAusCent(s.fest + 12 * s.monat) + ' (' + (s.fest ? H.euroAusCent(s.fest) + ' + ' : '') + '12 × ' + H.euroAusCent(s.monat) + ').';
    }
    bloecke.push(absatz((zusammen ? zusammen + ' ' : '') + STEUERHINWEIS, 'b-klein'));

    // Was drin ist
    var gruppen = (dok.gruppen || []).map(function (g) { return { titel: g.titel, punkte: H.liste(g.punkte) }; }).filter(function (g) { return g.punkte.length; });
    var leereGruppe = false;
    (dok.gruppen || []).forEach(function (g) {
      if (g.titel && g.titel.trim() && !H.liste(g.punkte).length) leereGruppe = true;
      if (g.titel && g.titel.trim() && !H.liste(g.punkte).length) hinweise.push('Unter „Was drin ist“ fehlen die Punkte für „' + g.titel.trim() + '“. Darauf stützt sich die Läuft-Garantie.');
    });
    var nicht = H.liste(dok.nichtDrin);
    if (gruppen.length || nicht.length) {
      bloecke.push(h2('Was drin ist'));
      var teile = gruppen.map(function (g) {
        return { n: g.punkte.length + 1, html: (g.titel ? h3(g.titel) : '') + g.punkte.map(function (p) { return punkt(p); }).join('') };
      });
      if (nicht.length) teile.push({ n: nicht.length + 1, html: h3('Nicht drin') + nicht.map(function (p) { return punkt(p, true); }).join('') });
      var alle = teile.reduce(function (sum, x) { return sum + x.n; }, 0);
      if (teile.length >= 2 && alle <= 26) {
        // zwei Spalten: links so viele Gruppen, bis etwa die Hälfte erreicht ist
        var links = '', rechts = '', zaehler = 0;
        teile.forEach(function (x, i) {
          if (i === 0 || (zaehler + x.n / 2 <= alle / 2 && !rechts)) { links += x.html; zaehler += x.n; } else rechts += x.html;
        });
        bloecke.push('<div class="b-spalten"><div>' + links + '</div><div>' + rechts + '</div></div>');
      } else {
        gruppen.forEach(function (g) {
          if (g.titel) bloecke.push(h3(g.titel));
          g.punkte.forEach(function (p) { bloecke.push(punkt(p)); });
        });
        if (nicht.length) {
          bloecke.push(h3('Nicht drin'));
          nicht.forEach(function (p) { bloecke.push(punkt(p, true)); });
        }
      }
    } else if (!leereGruppe) {
      hinweise.push('Unter „Was drin ist“ steht noch nichts. Darauf stützt sich die Läuft-Garantie.');
    }

    // Bedingungen
    bloecke.push(h2('Bedingungen'));
    var r = 0;
    var hatMonat = s.monatlich.length > 0;
    // Festpreis (seit 18.12.2026): eine Rechnung, wenn alles fertig ist, live erst nach der Zahlung
    var festRegel = (preisWort === 'Einrichtung' ? 'Die Einrichtung' : 'Den Festpreis') + ' zahlst du auf einmal: Die Rechnung kommt, wenn alles fertig ist, zahlbar innerhalb von ' + f.festpreisTage + NB + 'Tagen. Sobald sie bezahlt ist, schalte ich alles live.';
    if (s.fest > 0 && hatMonat) bloecke.push(regel(++r, 'Bezahlung.', festRegel + ' Die Betreuung kommt danach jeden Monat im Voraus per Rechnung, zahlbar innerhalb von ' + f.zahlungTage + NB + 'Tagen.'));
    else if (s.fest > 0) bloecke.push(regel(++r, 'Bezahlung.', festRegel));
    else if (hatMonat) bloecke.push(regel(++r, 'Bezahlung.', 'Die Betreuung kommt jeden Monat im Voraus per Rechnung, zahlbar innerhalb von ' + f.zahlungTage + NB + 'Tagen.'));
    if (hatMonat) bloecke.push(regel(++r, 'Laufzeit.', 'Die Betreuung läuft mindestens ' + f.mindestMonate + NB + 'Monate ab der Übergabe.' + (st && parseInt(st.gratisMonate, 10) ? (parseInt(st.gratisMonate, 10) === 1 ? ' Der Gratis-Monat zählt mit.' : ' Die Gratis-Monate zählen mit.') : '') + ' Danach kannst du jeden Monat zum Monatsende kündigen.'));
    var garantie = 'Macht deine Lösung in den ersten ' + f.garantieTage + NB + 'Tagen nach der Übergabe nicht, was hier unter „Was drin ist“ steht, bessere ich kostenlos nach. Klappt es dann innerhalb von ' + f.nachbesserungTage + NB + 'Tagen nach deiner Meldung immer noch nicht, ';
    if (s.fest > 0 && hatMonat) garantie += 'bekommst du ' + artikel + ' komplett zurück und kannst sofort kündigen. Was du für die Betreuung schon bezahlt hast, gibt es nicht zurück.';
    else if (s.fest > 0) garantie += 'bekommst du ' + artikel + ' komplett zurück.';
    else garantie += 'kannst du sofort kündigen.';
    garantie += ' Ausgenommen sind Ausfälle anderer Firmen (z. B. E-Mail-Anbieter), solange sie nicht an meiner ' + (preisWort === 'Einrichtung' ? 'Einrichtung' : 'Arbeit') + ' liegen.';
    bloecke.push(regel(++r, 'Läuft-Garantie.', garantie));
    if (dok.mengenRegel && hatMonat) bloecke.push(regel(++r, 'Menge.', 'In der Betreuung sind bis zu 500 Anfragen im Monat drin. Als Anfrage zählt jede neue Nachricht, die der Assistent liest. Aussortierter Spam zählt nicht. Sind es drei Monate am Stück mehr, reden wir über einen Aufpreis. Automatisch berechnet wird nichts.'));
    if (dok.referenz) bloecke.push(regel(++r, 'Referenz.', 'Die besonderen Bedingungen gelten, weil du Referenzbetrieb bist. Was du dafür tust, steht in der Referenz-Vereinbarung.'));
    // Zusatzzeile mit eigener Überschrift: „Titel. | Text“ (ohne „|“ wie bisher ohne Überschrift)
    H.liste(dok.zusatz).forEach(function (zeile) {
      var m = /^\s*([^|\s][^|]{0,39}?)\s*\|\s*([\s\S]+)$/.exec(zeile);
      if (!m) zeile = zeile.replace(/^\s*\|\s*/, '');   // „| Text“ ohne Überschrift: Strich weglassen
      bloecke.push(m ? regel(++r, m[1], m[2]) : regel(++r, '', zeile));
    });
    var halte = dok.referenz ? ' So lange halt ich dir den Referenzplatz frei.' : (s.nachlass ? ' So lange halt ich dir den Preis frei.' : '');
    bloecke.push(regel(++r, 'Gültigkeit.', 'Das Angebot gilt bis zum ' + H.datum(dok.gueltigBis) + '.' + halte));

    // Annahme
    bloecke.push(h2('Passt? Dann so:'));
    bloecke.push(unterschriftenBlock(dok, a, meine, a.unterschriftOrt, dok.datum));
    bloecke.push('<p class="b-absatz b-klein" data-halten>' + e('Oder ohne Drucker: Antworte mir per E-Mail mit „Angebot ' + (dok.nummer || '') + ' angenommen“.') + '</p>');
    bloecke.push(schluss('Pack ma’s.'));

    return {
      titel: 'Angebot ' + (dok.nummer || '') + ' ' + betrieb(dok),
      dateiname: datei(dok, 'Angebot'),
      claim: a.zusatz || 'KI für Betriebe',
      folgeClaim: 'Angebot ' + (dok.nummer || '') + ' · ' + betriebKurz(dok),
      anschrift: anschrift(dok, a),
      angaben: [['Angebotsnummer', dok.nummer || ''], ['Datum', H.datum(dok.datum)], ['Gültig bis', H.datum(dok.gueltigBis)]],
      bloecke: bloecke,
      fuss: fussVoll(a),
      hinweise: hinweise,
    };
  }
  function ortDatum(ort, datum) {
    return [ort, H.datum(datum)].filter(Boolean).join(', ');
  }

  /* ---------- 2. Rechnung ---------- */

  var RECHNUNGS_ARTEN = {
    anzahlung: { name: 'Anzahlung', unter: 'Anzahlungsrechnung' },
    schluss: { name: 'Rechnung', unter: '' },
    monat: { name: 'Monatsrechnung', unter: 'Betreuung' },
    frei: { name: 'Rechnung', unter: '' },
  };

  function rechnungSummen(dok) {
    var positionen = (dok.positionen || []).filter(function (p) { return p.titel || H.cent(p.betrag); });
    var abzuege = (dok.abzuege || []).filter(function (p) { return p.titel || H.cent(p.betrag); });
    var gesamt = positionen.reduce(function (s, p) { return s + H.cent(p.betrag); }, 0);
    var ab = abzuege.reduce(function (s, p) { return s + Math.abs(H.cent(p.betrag)); }, 0);
    return { positionen: positionen, abzuege: abzuege, gesamt: gesamt, ab: ab, zahlen: gesamt - ab };
  }
  KF.rechnungSummen = rechnungSummen;

  function zahlKasten(a, betragCent, bis, zweck) {
    var html = '<div class="b-kasten"><div class="gross">Bitte überweis ' + e(H.euroAusCent(betragCent)) + ' bis zum ' + e(H.datum(bis)) + '.</div>';
    html += '<div class="zeile"><span class="l">Empfänger</span><span class="w">' + e(a.kontoinhaber || a.name || '') + '</span></div>';
    html += '<div class="zeile"><span class="l">IBAN</span><span class="w">' + (a.iban ? e(a.iban) : fehlt('IBAN fehlt')) + '</span></div>';
    html += '<div class="zeile"><span class="l">Verwendungszweck</span><span class="w">' + e(zweck || '') + '</span></div></div>';
    return html;
  }

  function rechnung(dok, einst) {
    var a = absender(einst);
    var s = rechnungSummen(dok);
    var art = RECHNUNGS_ARTEN[dok.art] || RECHNUNGS_ARTEN.frei;
    var hinweise = [];
    hinweisAbsender(a, hinweise, true, true);
    if (!s.positionen.length) hinweise.push('Die Rechnung hat noch keine Position.');
    if (!dok.kunde || !dok.kunde.betrieb || !dok.kunde.strasse || !dok.kunde.ort) hinweise.push('Name und Anschrift des Betriebs müssen auf der Rechnung stehen.');
    if (s.zahlen < 0) hinweise.push('Die Abzüge sind höher als der Gesamtbetrag.');
    unlesbar((dok.positionen || []).concat(dok.abzuege || []).map(function (p) { return p.betrag; }), hinweise);
    if (dok.merke) hinweise.push(dok.merke);
    if (dok.art === 'monat' && dok.zeitraumVon && dok.datum && dok.datum < H.plusTage(dok.zeitraumVon, -20)) {
      hinweise.push('Die Rechnung ist für ' + H.monatName(dok.zeitraumVon) + ', das Rechnungsdatum ist aber schon der ' + H.datum(dok.datum) + '. Monatsrechnungen gehen am 1. des Monats raus. Stell das Datum um, wenn du sie erst dann schickst.');
    }
    if ((dok.abzuege || []).some(function (z) { return /…/.test(z.text || ''); })) hinweise.push('Bei „Anzahlung erhalten“ fehlen noch Nummer und Datum der Anzahlungsrechnung.');
    var bloecke = titel('Rechnung', dok.betreff || art.unter);
    bloecke.push(absatz(anrede(dok), 'b-luft'));
    bloecke.push(absatz(dok.einleitung));
    bloecke.push(postenKopf('Leistung'));
    s.positionen.forEach(function (p, i) { bloecke.push(posten(i + 1, { titel: p.titel, text: p.text, betragText: H.euro(p.betrag) })); });
    if (s.abzuege.length) {
      bloecke.push(summe('Gesamtbetrag', H.euroAusCent(s.gesamt)));
      s.abzuege.forEach(function (p) { bloecke.push(summe(p.titel || 'Abzug', H.euroAusCent(-Math.abs(H.cent(p.betrag))), p.text)); });
      bloecke.push(summe('Noch zu zahlen', H.euroAusCent(s.zahlen), '', true));
    } else {
      bloecke.push(summe('Zu zahlen', H.euroAusCent(s.zahlen), '', true));
    }
    bloecke.push(absatz(STEUERHINWEIS, 'b-klein'));
    bloecke.push(zahlKasten(a, s.zahlen, dok.zahlbarBis, dok.nummer));
    bloecke.push(absatz(dok.gruss, 'b-luft'));

    var angaben = [['Rechnungsnummer', dok.nummer || ''], ['Rechnungsdatum', H.datum(dok.datum)]];
    if (dok.leistung) angaben.push([dok.art === 'monat' ? 'Zeitraum' : 'Leistung', dok.leistung]);
    angaben.push(['Zahlbar bis', H.datum(dok.zahlbarBis)]);
    return {
      titel: 'Rechnung ' + (dok.nummer || '') + ' ' + betrieb(dok),
      dateiname: datei(dok, 'Rechnung'),
      claim: a.zusatz || 'KI für Betriebe',
      folgeClaim: 'Rechnung ' + (dok.nummer || '') + ' · ' + betriebKurz(dok),
      anschrift: anschrift(dok, a),
      angaben: angaben,
      bloecke: bloecke,
      fuss: fussVoll(a, true),
      hinweise: hinweise,
    };
  }

  /* ---------- 3. Zahlungserinnerung ---------- */

  function erinnerung(dok, einst) {
    var a = absender(einst);
    var hinweise = [];
    hinweisAbsender(a, hinweise, true);
    var betrag = H.cent(dok.betrag);
    unlesbar([dok.betrag], hinweise);
    if (!dok.rechnungNr || !dok.rechnungNr.trim()) hinweise.push('Die Rechnungsnummer fehlt. Ohne sie weiß der Betrieb nicht, um welche Rechnung es geht.');
    var f = fristen(einst);
    // Laut Plan geht die Erinnerung erst eine Woche nach dem Zahlungsziel raus
    if (dok.faelligAm && dok.datum && dok.datum < H.plusTage(dok.faelligAm, f.erinnerungTage)) {
      hinweise.push('Die Rechnung ' + (dok.faelligAm < dok.datum ? 'war' : 'ist') + ' erst am ' + H.datum(dok.faelligAm) + ' fällig. Die Erinnerung ist ab dem ' + H.datum(H.plusTage(dok.faelligAm, f.erinnerungTage)) + ' dran (' + f.erinnerungTage + ' Tage nach dem Zahlungsziel).');
    }
    var bloecke = titel('Zahlungserinnerung', 'Rechnung ' + (dok.rechnungNr || ''));
    bloecke.push(absatz(anrede(dok), 'b-luft'));
    bloecke.push(absatz(dok.text1));
    bloecke.push(zahlKasten(a, betrag, dok.neueFrist, dok.rechnungNr));
    bloecke.push(absatz(dok.text2, 'b-luft'));
    bloecke.push(absatz(dok.gruss, 'b-luft'));
    return {
      titel: 'Zahlungserinnerung ' + (dok.rechnungNr || '') + ' ' + betrieb(dok),
      dateiname: H.dateiname((dok.rechnungNr || 'R') + ' ' + betrieb(dok) + ' – Zahlungserinnerung') + '.pdf',
      claim: a.zusatz || 'KI für Betriebe',
      anschrift: anschrift(dok, a),
      angaben: [['Rechnungsnummer', dok.rechnungNr || ''], ['Rechnung vom', H.datum(dok.rechnungDatum)], ['War fällig am', H.datum(dok.faelligAm)], ['Datum', H.datum(dok.datum)]],
      bloecke: bloecke,
      fuss: fussVoll(a),
      hinweise: hinweise,
    };
  }

  /* ---------- 4. KI-Check: Ergebnis ---------- */

  function kicheck(dok, einst) {
    var a = absender(einst);
    var hinweise = [];
    var fresser = (dok.fresser || []).filter(function (z) { return z.was && z.was.trim(); });
    var summeStd = H.stunden(fresser.reduce(function (s, z) { return s + H.stunden(z.stunden); }, 0));
    var unter = betrieb(dok) + (dok.gespraechAm ? ' · Gespräch am ' + H.datum(dok.gespraechAm) : '');
    var bloecke = titel('Dein KI-Check', unter);
    bloecke.push(absatz(anrede(dok), 'b-luft'));
    bloecke.push(absatz(dok.einleitung));
    if (fresser.length) {
      var zahlwort = { 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs' }[fresser.length] || String(fresser.length);
      bloecke.push(h2(fresser.length === 1 ? 'Der größte Zeitfresser' : 'Die ' + zahlwort + ' größten Zeitfresser'));
      fresser.forEach(function (zf) {
        if (String(zf.stunden || '').trim() && !H.stunden(zf.stunden)) hinweise.push('Die Stunden „' + String(zf.stunden).trim() + '“ lassen sich nicht lesen und zählen als 0.');
      });
      fresser.forEach(function (zf, i) {
        var std = H.stunden(zf.stunden);
        bloecke.push('<div class="b-karte"><span class="zahl">' + (i + 1) + '</span><div class="mitte"><div class="titel">' + e(zf.was) + '</div>' +
          (zf.hilft || zf.hilftArt ? '<div class="hilft"><span class="b-fett">Was hilft:</span> ' + e([zf.hilftArt, zf.hilft].filter(Boolean).join('. ')) + '</div>' : '') + '</div>' +
          (std ? '<div class="stunden"><div class="n">ca. ' + e(H.stundenText(std)) + '</div><div class="e">' + (std === 1 ? 'Stunde' : 'Stunden') + ' pro Woche</div></div>' : '') + '</div>');
      });
      var fakten = '<div class="b-fakten"><div class="b-fakt"><div class="l">ZUSAMMEN</div><div class="w">ca. ' + e(H.stundenText(summeStd)) + ' ' + (summeStd === 1 ? 'Stunde' : 'Stunden') + ' pro Woche</div></div>';
      var spar = H.stunden(dok.sparbar);
      if (spar) fakten += '<div class="b-fakt"><div class="l">DAVON LASSEN SICH SPAREN</div><div class="w">ca. ' + e(H.stundenText(spar)) + ' ' + (spar === 1 ? 'Stunde' : 'Stunden') + ' pro Woche</div></div>';
      fakten += '</div>';
      bloecke.push(fakten);
      bloecke.push(absatz('Die Stunden sind eine Schätzung aus unserem Gespräch, keine Zusage.', 'b-klein'));
    } else {
      hinweise.push('Es ist noch kein Zeitfresser eingetragen.');
    }
    var hatNichts = dok.nichts && dok.nichts.trim();
    var hatEmpf = dok.empfehlung && dok.empfehlung.trim();
    if (hatNichts && hatEmpf) {
      bloecke.push('<div class="b-spalten" style="margin-top:6mm"><div>' + h2('Meine Empfehlung') + absatz(dok.empfehlung) + '</div><div>' + h2('Wo KI bei dir nichts bringt') + absatz(dok.nichts) + '</div></div>');
    } else if (hatEmpf) { bloecke.push(h2('Meine Empfehlung')); bloecke.push(absatz(dok.empfehlung)); }
    else if (hatNichts) { bloecke.push(h2('Wo KI bei dir nichts bringt')); bloecke.push(absatz(dok.nichts)); }
    if (dok.schritt && dok.schritt.trim()) bloecke.push('<div class="b-kasten"><div class="text"><span class="b-fett">Nächster Schritt:</span> ' + H.zeilen(dok.schritt) + '</div></div>');
    bloecke.push(schluss('Pack ma’s.'));
    return {
      titel: 'KI-Check ' + betrieb(dok),
      dateiname: datei(dok, 'KI-Check'),
      claim: a.zusatz || 'KI für Betriebe',
      folgeClaim: 'KI-Check · ' + betriebKurz(dok),
      anschrift: null,
      bloecke: bloecke,
      fuss: fussKurz(a),
      fussKurz: true,
      hinweise: hinweise,
    };
  }

  /* ---------- 5. Referenz-Vereinbarung ---------- */

  function referenz(dok, einst, meine) {
    var a = absender(einst);
    var hinweise = [];
    hinweisAbsender(a, hinweise, false);
    // Kein Untertitel: Die Angebotsnummer steht schon oben rechts, und so passen die Unterschriften auf Seite 1
    var bloecke = titel('Referenz-Vereinbarung', '');
    bloecke.push(absatz(anrede(dok), 'b-luft'));
    bloecke.push(absatz(dok.einleitung));
    var bekommst = H.liste(dok.bekommst);
    if (!bekommst.length) hinweise.push('Unter „Was du bekommst“ steht noch nichts.');
    var gibst = H.liste(dok.gibst);
    var sonst = H.liste(dok.sonst);
    // Geben und Nehmen nebeneinander: liest sich als Tausch und passt mit den Unterschriften auf eine Seite
    bloecke.push('<div class="b-spalten b-tausch"><div>' + h2('Was du bekommst') + bekommst.map(function (p) { return punkt(p); }).join('') +
      (sonst.length ? h2('Was sonst gilt') + sonst.map(function (p) { return punkt(p); }).join('') : '') +
      '</div><div>' + h2('Was ich dafür bekomm') + gibst.map(function (p) { return punkt(p); }).join('') +
      (dok.clipAus ? '' : haken('Freiwillig: ein kurzer Videoclip über deine Erfahrung.', !!dok.clip)) + '</div></div>');
    bloecke.push(h2('Einverstanden'));
    bloecke.push(unterschriftenBlock(dok, a, meine, a.unterschriftOrt, dok.datum));
    return {
      titel: 'Referenz-Vereinbarung ' + betrieb(dok),
      dateiname: datei(dok, 'Referenz-Vereinbarung'),
      claim: a.zusatz || 'KI für Betriebe',
      folgeClaim: 'Referenz-Vereinbarung · ' + betriebKurz(dok),
      anschrift: anschrift(dok, a),
      angaben: [['Nummer', dok.nummer || ''], ['Datum', H.datum(dok.datum)]].concat(dok.angebotNr ? [['Angebot', dok.angebotNr]] : []),
      bloecke: bloecke,
      fuss: fussVoll(a),
      hinweise: hinweise,
    };
  }

  /* ---------- 6. Übergabeprotokoll ---------- */

  function mindestEnde(start, monate) {
    var ziel = H.plusMonate(start, monate);
    return ziel.slice(8) === start.slice(8) ? H.plusTage(ziel, -1) : ziel;
  }
  function uebergabeDaten(dok, einst) {
    var f = fristen(einst);
    return {
      garantieBis: dok.start ? H.plusTage(dok.start, f.garantieTage) : '',
      // 3 Monate ab Start: Start 15.02. → läuft bis einschließlich 14.05.
      // Gibt es den Tag im Zielmonat nicht (Start 30.11. → Februar), endet die Frist am letzten Tag dieses Monats
      mindestBis: dok.start && dok.hatMonat ? mindestEnde(dok.start, f.mindestMonate) : '',
    };
  }
  KF.uebergabeDaten = uebergabeDaten;

  function uebergabe(dok, einst, meine) {
    var a = absender(einst);
    var f = fristen(einst);
    var d = uebergabeDaten(dok, einst);
    var hinweise = [];
    if (!dok.start) hinweise.push('Der Starttag fehlt. Ab ihm laufen Garantie und Mindestlaufzeit.');
    var bloecke = titel('Übergabe', [dok.loesung, betrieb(dok)].filter(Boolean).join(' · '));
    var fakten = '<div class="b-fakten"><div class="b-fakt"><div class="l">START AM</div><div class="w">' + e(H.datum(dok.start) || '–') + '</div></div>' +
      '<div class="b-fakt"><div class="l">LÄUFT-GARANTIE BIS</div><div class="w">' + e(H.datum(d.garantieBis) || '–') + '</div></div>';
    if (dok.hatMonat) fakten += '<div class="b-fakt"><div class="l">MINDESTLAUFZEIT BIS</div><div class="w">' + e(H.datum(d.mindestBis) || '–') + '</div></div>';
    fakten += '</div>';
    bloecke.push(fakten);
    bloecke.push(absatz(anrede(dok), 'b-luft'));
    bloecke.push(absatz(dok.einleitung));
    var funktionen = (dok.funktionen || []).filter(function (p) { return p.text && p.text.trim(); });
    bloecke.push(h2('Das läuft jetzt'));
    funktionen.forEach(function (p) { bloecke.push(haken(p.text, !!p.ok)); });
    if (!funktionen.length) hinweise.push('Die Funktionsliste ist leer. Sie zeigt, was übergeben wurde.');
    bloecke.push(haken('Einweisung: Ich hab dir gezeigt, wie alles funktioniert, und deine Fragen beantwortet.', !!dok.einweisung));
    if (dok.bemerkung && dok.bemerkung.trim()) { bloecke.push(h2('Offen oder Bemerkungen')); bloecke.push(absatz(dok.bemerkung)); }
    bloecke.push(h2('Was ab jetzt gilt'));
    bloecke.push(punkt('Macht die Lösung bis zum ' + (H.datum(d.garantieBis) || '…') + ' nicht, was oben steht, meld dich. Dann bessere ich kostenlos nach. Dafür hab ich ' + f.nachbesserungTage + NB + 'Tage ab deiner Meldung. Klappt’s dann immer noch nicht, gilt die Läuft-Garantie aus dem Angebot.'));
    if (dok.hatMonat) bloecke.push(punkt('Die Betreuung läuft mindestens bis zum ' + (H.datum(d.mindestBis) || '…') + '. Danach kannst du jeden Monat zum Monatsende kündigen.'));
    bloecke.push(punkt('Zugänge und Passwörter stehen nicht in diesem Protokoll. Die hast du getrennt bekommen.'));
    bloecke.push(h2('Übergeben und übernommen'));
    bloecke.push(unterschriftenBlock(dok, a, meine, dok.ortKunde || a.unterschriftOrt, dok.unterschriftAm || dok.datum));
    return {
      titel: 'Übergabeprotokoll ' + betrieb(dok),
      dateiname: datei(dok, 'Übergabeprotokoll'),
      claim: a.zusatz || 'KI für Betriebe',
      folgeClaim: 'Übergabe · ' + betriebKurz(dok),
      anschrift: null,
      bloecke: bloecke,
      fuss: fussKurz(a),
      fussKurz: true,
      hinweise: hinweise,
    };
  }

  KF.typen = TYPEN;
  KF.fristenStandard = FRISTEN;
  KF.fristen = fristen;
  KF.rechnungsArten = RECHNUNGS_ARTEN;
  KF.vorlagen = { angebot: angebot, rechnung: rechnung, erinnerung: erinnerung, kicheck: kicheck, referenz: referenz, uebergabe: uebergabe };
  KF.beschreibung = function (dok, einst, meine) {
    return KF.vorlagen[dok.typ](dok, einst || {}, meine || null);
  };
})();
