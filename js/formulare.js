/* Kniff Formulare – Eingabefelder
   Beschreibt für jeden Dokumenttyp die Felder (plan) und baut daraus das Formular.
   Feldarten: text, mehr (mehrzeilig), datum, geld, zahl, wahl, ja, liste, unterschrift, eigen. */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});
  var H = KF.hilfe;
  var e = H.e;

  function lies(obj, pfad) {
    return pfad.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }
  function setze(obj, pfad, wert) {
    var teile = pfad.split('.');
    var o = obj;
    for (var i = 0; i < teile.length - 1; i++) {
      if (o[teile[i]] == null || typeof o[teile[i]] !== 'object') o[teile[i]] = {};
      o = o[teile[i]];
    }
    o[teile[teile.length - 1]] = wert;
  }
  KF.lies = lies;
  KF.setze = setze;

  /* ---------- Pläne ---------- */

  var BETRIEB = {
    titel: 'Betrieb', offen: true, felder: [
      { k: 'kunde.betrieb', l: 'Name des Betriebs', t: 'text', art: 'betrieb', platz: 'z. B. Schreinerei Huber' },
      { k: 'kunde.name', l: 'Ansprechpartner', t: 'text', halb: true, platz: 'Vor- und Nachname' },
      { k: 'kunde.vorname', l: 'Vorname für die Anrede', t: 'text', halb: true },
      { k: 'kunde.strasse', l: 'Straße und Hausnummer', t: 'text', halb: true },
      { k: 'kunde.ort', l: 'PLZ und Ort', t: 'text', halb: true },
      { k: 'anrede', l: 'Anrede (leer = „Servus Vorname,“)', t: 'text', platz: 'Servus …,' },
    ],
  };
  var POSTEN = [
    { k: 'titel', l: 'Was', t: 'text' },
    { k: 'text', l: 'Beschreibung', t: 'mehr', klein: true },
    { k: 'betrag', l: 'Betrag in €', t: 'geld', halb: true },
  ];
  var UNTERSCHRIFT = {
    titel: 'Unterschriften', felder: [
      { k: 'mitMeiner', l: 'Meine Unterschrift einsetzen', t: 'ja' },
      { k: 'unterschriftKunde', l: 'Unterschrift vom Betrieb', t: 'unterschrift' },
      { k: 'ortKunde', l: 'Ort', t: 'text', halb: true, platz: 'z. B. Passau' },
      { k: 'unterschriftAm', l: 'Unterschrieben am', t: 'datum', halb: true },
    ],
  };

  var PLAENE = {
    angebot: [
      BETRIEB,
      { titel: 'Angebot', offen: true, felder: [
        { k: 'nummer', l: 'Angebotsnummer', t: 'text', halb: true },
        { k: 'datum', l: 'Datum', t: 'datum', halb: true },
        { k: 'gueltigBis', l: 'Gültig bis', t: 'datum', halb: true },
        { k: 'betreff', l: 'Zeile unter „Angebot“', t: 'text', platz: 'z. B. Anfrage-Assistent für die Schreinerei Huber' },
        { k: 'einleitung', l: 'Einleitung (nach der Anrede)', t: 'mehr' },
      ] },
      { titel: 'Bausteine', offen: true, felder: [{ t: 'eigen', art: 'bausteine' }] },
      { titel: 'Einmalig', felder: [
        { k: 'einmalig', t: 'liste', eintrag: 'Position', neu: { titel: '', text: '', betrag: '' }, felder: POSTEN },
        { k: 'preisWort', l: 'So heißt der Preis im Angebot', t: 'wahl', wahl: [['Einrichtung', 'Einrichtung'], ['Festpreis', 'Festpreis']], halb: true },
        { k: 'nachlass.aktiv', l: 'Nachlass zeigen', t: 'ja' },
        { k: 'nachlass.titel', l: 'Nachlass heißt', t: 'text', halb: true, wenn: 'nachlass.aktiv' },
        { k: 'nachlass.betrag', l: 'Nachlass in €', t: 'geld', halb: true, wenn: 'nachlass.aktiv' },
        { k: 'nachlass.text', l: 'Anlass für den Nachlass', t: 'mehr', klein: true, wenn: 'nachlass.aktiv' },
        { k: 'nachlass2.aktiv', l: 'Zweiten Nachlass zeigen', t: 'ja' },
        { k: 'nachlass2.titel', l: 'Zweiter Nachlass heißt', t: 'text', halb: true, wenn: 'nachlass2.aktiv' },
        { k: 'nachlass2.betrag', l: 'Zweiter Nachlass in €', t: 'geld', halb: true, wenn: 'nachlass2.aktiv' },
        { k: 'nachlass2.text', l: 'Anlass für den zweiten Nachlass', t: 'mehr', klein: true, wenn: 'nachlass2.aktiv' },
      ] },
      { titel: 'Jeden Monat', felder: [
        { k: 'monatlich', t: 'liste', eintrag: 'Position', neu: { titel: '', text: '', betrag: '' }, felder: POSTEN },
        { k: 'einstieg.aktiv', l: 'Einstiegspreis für die ersten Monate', t: 'ja' },
        { k: 'einstieg.gratisMonate', l: 'Monate gratis', t: 'zahl', halb: true, wenn: 'einstieg.aktiv' },
        { k: 'einstieg.monate', l: 'Danach Monate zum Einstiegspreis', t: 'zahl', halb: true, wenn: 'einstieg.aktiv' },
        { k: 'einstieg.preis', l: 'Einstiegspreis in € im Monat', t: 'geld', halb: true, wenn: 'einstieg.aktiv' },
      ] },
      { titel: 'Was drin ist', felder: [
        { k: 'gruppen', t: 'liste', eintrag: 'Gruppe', neu: { titel: '', punkte: '' }, felder: [
          { k: 'titel', l: 'Überschrift', t: 'text' },
          { k: 'punkte', l: 'Punkte (eine Zeile pro Punkt)', t: 'mehr' },
        ] },
        { k: 'nichtDrin', l: 'Nicht drin (eine Zeile pro Punkt)', t: 'mehr' },
      ] },
      { titel: 'Bedingungen', felder: [
        { k: 'referenz', l: 'Referenzbetrieb (Hinweis auf die Referenz-Vereinbarung)', t: 'ja' },
        { k: 'mengenRegel', l: 'Regel zur Menge zeigen (bis 500 Anfragen im Monat)', t: 'ja' },
        { k: 'zusatz', l: 'Eigene Regeln (eine Zeile pro Regel)', t: 'mehr', tipp: 'Bezahlung, Laufzeit, Läuft-Garantie und Gültigkeit setzt die App von selbst ein. Mit fetter Überschrift: erst eine kurze Überschrift mit Punkt, dann „|“, dann der Text, z. B. „Extras. | Auf Wunsch dazu: …“. Das „|“ gibt’s am iPhone unter „#+=“, am Mac mit Option+7.' },
      ] },
      UNTERSCHRIFT,
    ],
    rechnung: [
      BETRIEB,
      { titel: 'Rechnung', offen: true, felder: [
        { k: 'art', l: 'Art', t: 'wahl', wahl: [['schluss', 'Festpreis (alles fertig)'], ['monat', 'Monatsrechnung Betreuung'], ['anzahlung', 'Anzahlung (nur wenn ausgemacht)'], ['frei', 'Sonstige Rechnung']], halb: true },
        { k: 'nummer', l: 'Rechnungsnummer', t: 'text', halb: true },
        { k: 'datum', l: 'Rechnungsdatum', t: 'datum', halb: true },
        { k: 'zahlbarBis', l: 'Zahlbar bis', t: 'datum', halb: true },
        { k: 'leistung', l: 'Leistungsdatum oder Zeitraum', t: 'text', platz: 'z. B. Fertigstellung am 15.02.2027 oder 01.01.–31.01.2027' },
        { k: 'betreff', l: 'Zeile unter „Rechnung“', t: 'text' },
        { k: 'einleitung', l: 'Einleitung (nach der Anrede)', t: 'mehr' },
      ] },
      { titel: 'Positionen', offen: true, felder: [
        { k: 'positionen', t: 'liste', eintrag: 'Position', neu: { titel: '', text: '', betrag: '' }, felder: POSTEN },
      ] },
      { titel: 'Abzüge (z. B. erhaltene Anzahlung)', felder: [
        { k: 'abzuege', t: 'liste', eintrag: 'Abzug', neu: { titel: 'Anzahlung erhalten', text: '', betrag: '' }, felder: [
          { k: 'titel', l: 'Was', t: 'text' },
          { k: 'text', l: 'Rechnung und Datum der Anzahlung', t: 'text', platz: 'Rechnung R-… vom …' },
          { k: 'betrag', l: 'Betrag in €', t: 'geld', halb: true },
        ] },
      ] },
      { titel: 'Schluss', felder: [{ k: 'gruss', l: 'Gruß', t: 'mehr', klein: true }] },
    ],
    erinnerung: [
      BETRIEB,
      { titel: 'Um welche Rechnung geht es', offen: true, felder: [
        { k: 'rechnungNr', l: 'Rechnungsnummer', t: 'text', halb: true },
        { k: 'rechnungDatum', l: 'Rechnung vom', t: 'datum', halb: true },
        { k: 'betrag', l: 'Offener Betrag in €', t: 'geld', halb: true },
        { k: 'faelligAm', l: 'War fällig am', t: 'datum', halb: true },
      ] },
      { titel: 'Erinnerung', offen: true, felder: [
        { k: 'datum', l: 'Datum', t: 'datum', halb: true },
        { k: 'neueFrist', l: 'Neue Frist', t: 'datum', halb: true },
        { t: 'eigen', art: 'erinnerungTexte' },
        { k: 'text1', l: 'Text vor dem Kasten', t: 'mehr' },
        { k: 'text2', l: 'Text nach dem Kasten', t: 'mehr' },
        { k: 'gruss', l: 'Gruß', t: 'text' },
      ] },
    ],
    kicheck: [
      BETRIEB,
      { titel: 'Gespräch', offen: true, felder: [
        { k: 'nummer', l: 'Nummer', t: 'text', halb: true },
        { k: 'datum', l: 'Datum', t: 'datum', halb: true },
        { k: 'gespraechAm', l: 'Gespräch am', t: 'datum', halb: true },
        { k: 'einleitung', l: 'Einleitung (nach der Anrede)', t: 'mehr' },
      ] },
      { titel: 'Zeitfresser', offen: true, felder: [
        { k: 'fresser', t: 'liste', eintrag: 'Zeitfresser', neu: { was: '', stunden: '', hilftArt: '', hilft: '' }, felder: [
          { k: 'was', l: 'Wo geht die Zeit drauf', t: 'text' },
          { k: 'stunden', l: 'Stunden pro Woche (geschätzt)', t: 'zahl', halb: true },
          { k: 'hilftArt', l: 'Was hilft', t: 'wahl', halb: true, wahl: [['', 'keine Angabe'], ['Anfrage-Assistent', 'Anfrage-Assistent'], ['Automatisierung', 'Automatisierung'], ['Web-App', 'Web-App'], ['Website', 'Website']] },
          { k: 'hilft', l: 'In einem Satz: wie', t: 'mehr', klein: true },
        ] },
        { k: 'sparbar', l: 'Davon lassen sich sparen (Stunden pro Woche, geschätzt)', t: 'zahl', halb: true, tipp: 'Leer lassen, wenn du keine Zahl nennen willst.' },
      ] },
      { titel: 'Einordnung', offen: true, felder: [
        { k: 'nichts', l: 'Wo KI bei dir nichts bringt', t: 'mehr' },
        { k: 'empfehlung', l: 'Meine Empfehlung', t: 'mehr' },
        { k: 'schritt', l: 'Nächster Schritt', t: 'mehr' },
      ] },
    ],
    referenz: [
      BETRIEB,
      { titel: 'Vereinbarung', offen: true, felder: [
        { k: 'nummer', l: 'Nummer', t: 'text', halb: true },
        { k: 'datum', l: 'Datum', t: 'datum', halb: true },
        { k: 'angebotNr', l: 'Gehört zum Angebot', t: 'text', halb: true, platz: 'A-…' },
        { k: 'einleitung', l: 'Einleitung (nach der Anrede)', t: 'mehr' },
        { k: 'bekommst', l: 'Was der Betrieb bekommt (eine Zeile pro Punkt)', t: 'mehr' },
        { k: 'gibst', l: 'Was du dafür bekommst (eine Zeile pro Punkt)', t: 'mehr' },
        { k: 'clipAus', l: 'Zeile zum Videoclip weglassen', t: 'ja' },
        { k: 'clip', l: 'Der Betrieb macht freiwillig einen kurzen Videoclip', t: 'ja', wenn: '!clipAus' },
        { k: 'sonst', l: 'Was sonst gilt (eine Zeile pro Punkt)', t: 'mehr' },
      ] },
      UNTERSCHRIFT,
    ],
    uebergabe: [
      BETRIEB,
      { titel: 'Übergabe', offen: true, felder: [
        { k: 'nummer', l: 'Nummer', t: 'text', halb: true },
        { k: 'datum', l: 'Datum', t: 'datum', halb: true },
        { k: 'loesung', l: 'Was übergeben wird', t: 'text', platz: 'z. B. Anfrage-Assistent' },
        { k: 'start', l: 'Starttag (ab hier laufen die Fristen)', t: 'datum', halb: true },
        { k: 'angebotNr', l: 'Gehört zum Angebot', t: 'text', halb: true, platz: 'A-…' },
        { k: 'hatMonat', l: 'Mit monatlicher Betreuung (Mindestlaufzeit zeigen)', t: 'ja' },
        { k: 'einleitung', l: 'Einleitung (nach der Anrede)', t: 'mehr' },
      ] },
      { titel: 'Das läuft jetzt', offen: true, felder: [
        { k: 'funktionen', t: 'liste', eintrag: 'Funktion', neu: { text: '', ok: true }, felder: [
          { k: 'text', l: 'Funktion', t: 'mehr', klein: true },
          { k: 'ok', l: 'Läuft', t: 'ja' },
        ] },
        { k: 'einweisung', l: 'Einweisung ist erledigt', t: 'ja' },
        { k: 'bemerkung', l: 'Offen oder Bemerkungen', t: 'mehr' },
      ] },
      UNTERSCHRIFT,
    ],
  };
  KF.plaene = PLAENE;

  /* ---------- Formular bauen ----------
     ziel: Element, dok: Daten, opt: { geaendert(pfad, neuAufbauen), eigen(art, ziel), betriebe: [...] } */
  var laufendeNr = 0;

  KF.formularBauen = function (ziel, dok, plan, opt) {
    var offen = {};
    Array.prototype.forEach.call(ziel.querySelectorAll('details.gruppe'), function (d) { offen[d.getAttribute('data-titel')] = d.open; });
    ziel.innerHTML = '';
    plan.forEach(function (gruppe) {
      var d = document.createElement('details');
      d.className = 'gruppe';
      d.setAttribute('data-titel', gruppe.titel);
      d.open = gruppe.titel in offen ? offen[gruppe.titel] : !!gruppe.offen;
      d.innerHTML = '<summary><span>' + e(gruppe.titel) + '</span><span class="pfeil"></span></summary><div class="innen"></div>';
      var innen = d.querySelector('.innen');
      gruppe.felder.forEach(function (f) { feld(innen, dok, f, '', opt); });
      ziel.appendChild(d);
    });
  };

  function feld(ziel, daten, f, vor, opt) {
    if (f.wenn) {
      // „wenn: 'feld'“ zeigt das Feld nur, wenn feld an ist, „wenn: '!feld'“ nur, wenn es aus ist
      var nicht = f.wenn.charAt(0) === '!';
      var an = !!lies(daten, nicht ? f.wenn.slice(1) : f.wenn);
      if (nicht ? an : !an) return;
    }
    var pfad = f.k;
    var id = 'f' + (++laufendeNr);
    var wert = pfad ? lies(daten, pfad) : undefined;
    var huelle = document.createElement('div');
    huelle.className = 'feld' + (f.halb ? ' halb' : '');
    function melde(neuAufbauen) { opt.geaendert(vor + (pfad || ''), !!neuAufbauen); }

    if (f.t === 'eigen') {
      opt.eigen(f.art, huelle);
      ziel.appendChild(huelle);
      return;
    }
    if (f.t === 'ja') {
      huelle.innerHTML = '<label class="ja"><input type="checkbox" id="' + id + '"><span>' + e(f.l) + '</span></label>';
      var haken = huelle.querySelector('input');
      haken.checked = !!wert;
      haken.addEventListener('change', function () { setze(daten, pfad, haken.checked); melde(true); });
      ziel.appendChild(huelle);
      return;
    }
    if (f.t === 'liste') {
      var liste = Array.isArray(wert) ? wert : [];
      if (!Array.isArray(wert)) setze(daten, pfad, liste);
      liste.forEach(function (eintrag, i) {
        var kasten = document.createElement('div');
        kasten.className = 'eintrag';
        kasten.innerHTML = '<div class="kopfzeile"><span>' + e(f.eintrag) + ' ' + (i + 1) + '</span><button type="button" class="knopf klein still gefahr">Entfernen</button></div>';
        kasten.querySelector('button').addEventListener('click', function () { liste.splice(i, 1); melde(true); });
        f.felder.forEach(function (unter) { feld(kasten, eintrag, unter, vor + pfad + '.' + i + '.', opt); });
        ziel.appendChild(kasten);
      });
      var dazu = document.createElement('div');
      dazu.className = 'reihe';
      dazu.innerHTML = '<button type="button" class="knopf klein">+ ' + e(f.eintrag) + '</button>';
      dazu.querySelector('button').addEventListener('click', function () { liste.push(JSON.parse(JSON.stringify(f.neu))); melde(true); });
      ziel.appendChild(dazu);
      return;
    }
    if (f.t === 'unterschrift') {
      huelle.innerHTML = '<span class="beschriftung">' + e(f.l) + '</span><div class="unterschrift-zeige"></div><div class="reihe" style="margin-top:8px"><button type="button" class="knopf klein" data-a="neu">Unterschreiben lassen</button><button type="button" class="knopf klein still gefahr" data-a="weg">Entfernen</button></div>';
      var zeige = huelle.querySelector('.unterschrift-zeige');
      var bild = KF.unterschriftSvg(wert);
      if (bild) zeige.innerHTML = bild; else { zeige.classList.add('leer-feld'); zeige.textContent = 'noch keine Unterschrift'; }
      huelle.querySelector('[data-a="weg"]').hidden = !bild;
      huelle.querySelector('[data-a="neu"]').addEventListener('click', function () {
        KF.unterschreiben(f.l, function (u) { setze(daten, pfad, u); melde(true); });
      });
      huelle.querySelector('[data-a="weg"]').addEventListener('click', function () { setze(daten, pfad, null); melde(true); });
      ziel.appendChild(huelle);
      return;
    }

    var eingabe;
    if (f.t === 'mehr') {
      eingabe = document.createElement('textarea');
      eingabe.rows = f.klein ? 2 : 4;
      if (f.klein) eingabe.style.minHeight = '64px';
    } else if (f.t === 'wahl') {
      eingabe = document.createElement('select');
      f.wahl.forEach(function (w) {
        var o = document.createElement('option');
        o.value = w[0]; o.textContent = w[1];
        eingabe.appendChild(o);
      });
    } else {
      eingabe = document.createElement('input');
      eingabe.type = f.t === 'datum' ? 'date' : 'text';
      if (f.t === 'geld' || f.t === 'zahl') eingabe.inputMode = 'decimal';
      eingabe.autocomplete = 'off';
    }
    eingabe.id = id;
    if (f.platz) eingabe.placeholder = f.platz;
    eingabe.value = wert == null ? '' : String(wert);
    var marke = document.createElement('label');
    marke.htmlFor = id;
    marke.textContent = f.l;
    huelle.appendChild(marke);
    huelle.appendChild(eingabe);
    if (f.tipp) { var tipp = document.createElement('div'); tipp.className = 'tipp'; tipp.textContent = f.tipp; huelle.appendChild(tipp); }

    if (f.art === 'betrieb') {
      var dl = document.createElement('datalist');
      dl.id = id + 'l';
      (opt.betriebe || []).forEach(function (b) { var o = document.createElement('option'); o.value = b.betrieb; dl.appendChild(o); });
      eingabe.setAttribute('list', dl.id);
      huelle.appendChild(dl);
    }
    var vorher = eingabe.value;
    // Bekannten Betrieb einsetzen: erst bei der Auswahl aus der Liste oder beim Verlassen des Felds.
    // Beim Tippen nicht, sonst springt bei „Schreinerei Huber Zweigstelle“ schon bei „Schreinerei Huber“ die fremde Anschrift rein.
    var gefuelltFuer = eingabe.value.trim().toLowerCase();
    function betriebEinsetzen() {
      var name = eingabe.value.trim().toLowerCase();
      var bekannt = (opt.betriebe || []).filter(function (b) { return (b.betrieb || '').trim().toLowerCase() === name; })[0];
      if (!bekannt || name === gefuelltFuer) return false;
      gefuelltFuer = name;
      opt.betriebGewaehlt(bekannt);
      return true;
    }
    if (f.art === 'betrieb') eingabe.addEventListener('change', function () { betriebEinsetzen(); });
    eingabe.addEventListener(f.t === 'wahl' || f.t === 'datum' ? 'change' : 'input', function (ev) {
      setze(daten, pfad, eingabe.value);
      if (f.art === 'betrieb') {
        var getippt = ev && typeof ev.inputType === 'string' && /^(insertText|insertCompositionText|delete)/.test(ev.inputType);
        if (!getippt && betriebEinsetzen()) { vorher = eingabe.value; return; }
      }
      var alt = vorher;
      vorher = eingabe.value;
      opt.geaendert(vor + pfad, f.t === 'wahl' || (f.t === 'datum' && pfad === 'datum'), alt);
    });
    if (f.t === 'geld') {
      eingabe.addEventListener('blur', function () {
        if (!eingabe.value.trim()) return;
        // Einen Tippfehler wie „2.00O“ stehen lassen: Der Hinweis sagt, was nicht stimmt. Würde hier „0,00“ draus, fiele er nicht mehr auf.
        if (!H.geldLesbar(eingabe.value)) return;
        var sauber = H.betragText(H.cent(eingabe.value));
        if (sauber !== eingabe.value) { eingabe.value = sauber; setze(daten, pfad, sauber); opt.geaendert(vor + pfad, false); }
      });
    }
    ziel.appendChild(huelle);
  }
})();
