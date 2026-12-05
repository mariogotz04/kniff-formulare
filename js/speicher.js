/* Kniff Formulare – Speicher
   Alles bleibt im Browser dieses Geräts (localStorage): Einstellungen, Dokumente,
   Betriebe, die eigene Unterschrift. Nichts davon wird irgendwohin geschickt. */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});
  var H = KF.hilfe;
  var VOR = 'kniff-formulare.';
  var ersatz = {}; // falls der Browser keinen Speicher erlaubt

  function lesen(name, sonst) {
    var roh = null;
    if (Object.prototype.hasOwnProperty.call(ersatz, name)) roh = ersatz[name];
    else { try { roh = localStorage.getItem(VOR + name); } catch (f) { roh = null; } }
    if (roh == null) return sonst;
    try { return JSON.parse(roh); } catch (f2) { return sonst; }
  }
  function schreiben(name, wert) {
    var roh = JSON.stringify(wert);
    try { localStorage.setItem(VOR + name, roh); delete ersatz[name]; return true; } catch (f) { ersatz[name] = roh; return false; }
  }

  var S = (KF.speicher = {});

  S.einstellungen = function () { return lesen('einstellungen', {}); };
  S.setzeEinstellungen = function (wert) { return schreiben('einstellungen', wert || {}); };
  S.hatEinstellungen = function () {
    var a = S.einstellungen().absender;
    return !!(a && a.name);
  };

  S.meine = function () { return lesen('unterschrift', null); };
  S.setzeMeine = function (u) { return schreiben('unterschrift', u); };

  S.dokumente = function () {
    return lesen('dokumente', []).sort(function (a, b) { return (b.geaendert || 0) - (a.geaendert || 0); });
  };
  S.dokument = function (id) {
    return lesen('dokumente', []).filter(function (d) { return d.id === id; })[0] || null;
  };
  S.sichere = function (dok) {
    var alle = lesen('dokumente', []);
    dok.geaendert = Date.now();
    var stelle = -1;
    alle.forEach(function (d, i) { if (d.id === dok.id) stelle = i; });
    if (stelle >= 0) alle[stelle] = dok; else alle.push(dok);
    var ok = schreiben('dokumente', alle);
    merkeBetrieb(dok.kunde);
    return ok;
  };
  S.loesche = function (id) {
    return schreiben('dokumente', lesen('dokumente', []).filter(function (d) { return d.id !== id; }));
  };

  function merkeBetrieb(kunde) {
    if (!kunde || !kunde.betrieb || !kunde.betrieb.trim()) return;
    var alle = lesen('betriebe', []);
    var name = kunde.betrieb.trim().toLowerCase();
    var kopie = JSON.parse(JSON.stringify(kunde));
    var stelle = -1;
    alle.forEach(function (b, i) { if ((b.betrieb || '').trim().toLowerCase() === name) stelle = i; });
    if (stelle >= 0) alle[stelle] = kopie; else alle.push(kopie);
    schreiben('betriebe', alle);
  }
  S.betriebe = function () {
    return lesen('betriebe', []).sort(function (a, b) { return (a.betrieb || '').localeCompare(b.betrieb || '', 'de'); });
  };
  S.loescheBetrieb = function (name) {
    var n = String(name || '').trim().toLowerCase();
    return schreiben('betriebe', lesen('betriebe', []).filter(function (b) { return (b.betrieb || '').trim().toLowerCase() !== n; }));
  };

  /* Nummern mit Datum, z. B. R-2027-0215-1. Der Zähler gilt pro Tag und pro Gerät. */
  S.naechsteNummer = function (kuerzel, datum) {
    var stamm = kuerzel + '-' + H.datumKurz(datum || H.heute()) + '-';
    var hoechste = 0;
    lesen('dokumente', []).forEach(function (d) {
      [d.nummer, d.rechnungNr].forEach(function (nr) {
        if (nr && nr.indexOf(stamm) === 0) {
          var n = parseInt(nr.slice(stamm.length), 10);
          if (n > hoechste) hoechste = n;
        }
      });
    });
    var zaehler = lesen('zaehler', {});
    if ((zaehler[stamm] || 0) > hoechste) hoechste = zaehler[stamm];
    return stamm + (hoechste + 1);
  };
  // Vergebene Nummer merken, damit sie auch nach dem Löschen des Dokuments nicht noch mal kommt
  S.merkeNummer = function (nummer) {
    var m = /^(.*-)(\d+)$/.exec(nummer || '');
    if (!m) return;
    var zaehler = lesen('zaehler', {});
    var n = parseInt(m[2], 10);
    if (n > (zaehler[m[1]] || 0)) { zaehler[m[1]] = n; schreiben('zaehler', zaehler); }
  };

  /* Sicherung: alles außer den Einstellungen (die haben ihre eigene Datei) */
  S.sicherung = function () {
    return {
      art: 'kniff-formulare-sicherung',
      stand: new Date().toISOString(),
      dokumente: lesen('dokumente', []),
      betriebe: lesen('betriebe', []),
      zaehler: lesen('zaehler', {}),
      unterschrift: lesen('unterschrift', null),
    };
  };
  // Lädt eine Sicherung dazu: vorhandene Dokumente bleiben, gleiche (gleiche id) nimmt die neuere Fassung
  S.ladeSicherung = function (daten) {
    if (!daten || daten.art !== 'kniff-formulare-sicherung' || !Array.isArray(daten.dokumente)) throw new Error('Das ist keine Sicherung von Kniff Formulare.');
    var alle = lesen('dokumente', []);
    var nachId = {};
    alle.forEach(function (d) { nachId[d.id] = d; });
    var neu = 0;
    daten.dokumente.forEach(function (d) {
      if (!d || !d.id || !d.typ) return;
      if (!nachId[d.id]) { nachId[d.id] = d; neu++; }
      else if ((d.geaendert || 0) > (nachId[d.id].geaendert || 0)) nachId[d.id] = d;
    });
    schreiben('dokumente', Object.keys(nachId).map(function (k) { return nachId[k]; }));
    (daten.betriebe || []).forEach(merkeBetrieb);
    var zaehler = lesen('zaehler', {});
    Object.keys(daten.zaehler || {}).forEach(function (k) { if ((daten.zaehler[k] || 0) > (zaehler[k] || 0)) zaehler[k] = daten.zaehler[k]; });
    schreiben('zaehler', zaehler);
    if (daten.unterschrift && !lesen('unterschrift', null)) schreiben('unterschrift', daten.unterschrift);
    return neu;
  };
  S.allesLoeschen = function () {
    ['einstellungen', 'dokumente', 'betriebe', 'zaehler', 'unterschrift'].forEach(function (n) {
      delete ersatz[n];
      try { localStorage.removeItem(VOR + n); } catch (f) { /* gesperrter Speicher: nichts zu entfernen */ }
    });
  };
})();
