/* Kniff Formulare – PDF erzeugen
   erzeugePdf(dok): setzt die Seiten unsichtbar in voller Größe und schreibt daraus das PDF.
   Dazu der Weg „auf Zuruf“: Ein Auftrag in der Adresse (#auftrag=…) wird ohne Oberfläche
   ausgeführt, das PDF steht danach als Text in der Seite (für werkzeuge/pdf-auf-zuruf.py). */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});

  KF.schriftenBereit = function () {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([400, 500, 600, 700].map(function (s) { return document.fonts.load(s + ' 12px Outfit'); })).then(function () { return document.fonts.ready; });
  };

  KF.erzeugePdf = function (dok, einst, meine) {
    var b = KF.beschreibung(dok, einst, meine);
    var bank = document.createElement('div');
    bank.setAttribute('aria-hidden', 'true');
    bank.style.cssText = 'position:fixed;left:-100000px;top:0;width:210mm;pointer-events:none;';
    document.body.appendChild(bank);
    return KF.schriftenBereit().then(function () {
      var blaetter = KF.seitenBauen(bank, b);
      if (blaetter.abgeschnitten) b.hinweise = (b.hinweise || []).concat([KF.hinweisZuLang]);
      return KF.pdfAusSeiten(blaetter, { titel: b.titel, autor: (einst && einst.absender && einst.absender.firma) || 'Kniff.' });
    }).then(function (ergebnis) {
      document.body.removeChild(bank);
      return { bytes: ergebnis.bytes, name: b.dateiname, hinweise: b.hinweise || [], fehlendeZeichen: ergebnis.fehlendeZeichen, messung: ergebnis.messung };
    }, function (fehler) {
      if (bank.parentNode) document.body.removeChild(bank);
      throw fehler;
    });
  };

  function base64(bytes) {
    var text = '';
    for (var i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(text);
  }
  KF.base64 = base64;

  /* Auftrag aus der Adresse lesen: #auftrag=<Base64 von UTF-8-JSON> */
  KF.auftragLesen = function () {
    var m = /^#auftrag=(.+)$/.exec(location.hash || '');
    if (!m) return null;
    var roh = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    var bytes = new Uint8Array(roh.length);
    for (var i = 0; i < roh.length; i++) bytes[i] = roh.charCodeAt(i);
    return JSON.parse(new TextDecoder('utf-8').decode(bytes));
  };

  /* auftrag: { einstellungen, unterschrift, typ, dokument: {...}, schritte: [["anfrage", 1], ["whatsapp"], ...], danach: {...} } */
  KF.dokumentAusAuftrag = function (auftrag) {
    var einst = auftrag.einstellungen || {};
    var D = KF.dokumente;
    var dok = D.neu(auftrag.typ, einst);
    function mische(quelle) {
      Object.keys(quelle || {}).forEach(function (k) {
        if (k === 'kunde') Object.assign(dok.kunde, quelle.kunde);
        else dok[k] = quelle[k];
      });
    }
    var vorher = dok.datum;
    var eigeneNummer = auftrag.dokument && auftrag.dokument.nummer;
    mische(auftrag.dokument);
    if (dok.datum !== vorher) {
      // Fristen und Nummer ans gewünschte Datum anpassen, außer der Auftrag nennt sie selbst
      var fest = {};
      ['gueltigBis', 'zahlbarBis', 'neueFrist'].forEach(function (k) { if (auftrag.dokument && auftrag.dokument[k]) fest[k] = auftrag.dokument[k]; else delete dok[k]; });
      D.datumGeaendert(dok, vorher, einst);
      Object.assign(dok, fest);
      if (eigeneNummer) dok.nummer = eigeneNummer;
    }
    (auftrag.schritte || []).forEach(function (s) {
      if (s[0] === 'anfrage') D.bausteinAnfrage(dok, einst, s[1] || 0);
      else if (s[0] === 'whatsapp') D.bausteinWhatsapp(dok, einst);
      else if (s[0] === 'projekt') {
        // ["projekt", "Web-App", 2000]: der dritte Wert ist der Festpreis des Postens
        D.bausteinProjekt(dok, s[1] || 'Automatisierung');
        if (s[2] != null) dok.einmalig.forEach(function (p) { if (p.titel === (s[1] || 'Automatisierung')) p.betrag = KF.hilfe.betragText(KF.hilfe.cent(s[2])); });
      }
      else if (s[0] === 'betreuung') D.bausteinBetreuung(dok, s[1]);
      else if (s[0] === 'erstesProjekt') D.bausteinErstesProjekt(dok, einst);
      else if (s[0] === 'erinnerungTexte') D.erinnerungTexte(dok);
    });
    mische(auftrag.danach);
    return dok;
  };

  function melde(id, text, merkmale) {
    var aus = document.createElement('pre');
    aus.id = id;
    Object.keys(merkmale || {}).forEach(function (k) { aus.setAttribute(k, merkmale[k]); });
    aus.textContent = text;
    document.body.appendChild(aus);
  }

  // Gibt true zurück, wenn ein Auftrag in der Adresse stand (dann startet die Oberfläche nicht)
  KF.auftragStarten = function () {
    var auftrag = null;
    try { auftrag = KF.auftragLesen(); } catch (fehler) { melde('kf-fehler', 'Auftrag nicht lesbar: ' + fehler); return true; }
    if (!auftrag) return false;
    document.documentElement.classList.add('kf-auftrag');
    KF.auftragAusfuehren(auftrag);
    return true;
  };

  KF.auftragAusfuehren = function (auftrag) {
    var dok = KF.dokumentAusAuftrag(auftrag);
    return KF.erzeugePdf(dok, auftrag.einstellungen || {}, auftrag.unterschrift || null).then(function (erg) {
      melde('kf-ergebnis', base64(erg.bytes), { 'data-name': erg.name, 'data-hinweise': JSON.stringify(erg.hinweise), 'data-zeichen': JSON.stringify(erg.fehlendeZeichen), 'data-messung': JSON.stringify(erg.messung || {}) });
    }).catch(function (fehler) {
      melde('kf-fehler', String((fehler && fehler.stack) || fehler));
    });
  };
})();
