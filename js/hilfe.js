/* Kniff Formulare – kleine Helfer: Text sichern, Geld, Datum */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});
  var H = (KF.hilfe = {});
  var NBSP = ' ';

  H.e = function (text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  // Mehrzeiliger Text → HTML mit Zeilenumbrüchen
  H.zeilen = function (text) {
    return H.e(text).replace(/\r?\n/g, '<br>');
  };
  // Text mit einer Zeile pro Eintrag → Liste ohne leere Zeilen
  H.liste = function (text) {
    if (Array.isArray(text)) return text.filter(function (t) { return String(t).trim(); });
    return String(text || '').split(/\r?\n/).map(function (t) { return t.trim(); }).filter(Boolean);
  };
  H.gross = function (text) {
    return String(text || '').toLocaleUpperCase('de-DE');
  };

  // Geld immer in Cent rechnen, damit keine Rundungsreste entstehen
  // Eingabe → Zahl als Text ("1250.5") oder null, wenn sie sich nicht sicher lesen lässt
  function zahlText(wert) {
    var t = String(wert == null ? '' : wert).trim().replace(/[€\s\u00a0]/g, '').replace(/[\u2212\u2013\u2014]/g, '-');
    // „120,-“ ist eine übliche Schreibweise für 120 €, ein „+“ davor stört nicht
    t = t.replace(/,-$/, '').replace(/^\+/, '');
    if (!t) return '';
    var komma = t.lastIndexOf(','), punkt = t.lastIndexOf('.');
    // „1,250.50“: englische Schreibweise, das Komma trennt Tausender
    if (komma >= 0 && punkt > komma) t = t.replace(/,/g, '');
    else if (komma >= 0) t = t.replace(/\./g, '').replace(',', '.');
    // „1.250“ oder „12.500“ ohne Komma: Der Punkt trennt Tausender, er ist kein Komma
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^-?\d+(\.\d+)?$/.test(t) ? t : null;
  }
  H.cent = function (wert) {
    if (typeof wert === 'number') return Math.round(wert * 100);
    var t = zahlText(wert);
    return t ? Math.round(parseFloat(t) * 100) : 0;
  };
  // false bei Tippfehlern wie „1.25O“ oder „120,-“: Dann rechnet die App mit 0 und sagt es dazu
  H.geldLesbar = function (wert) {
    return typeof wert === 'number' || zahlText(wert) !== null;
  };
  H.euroAusCent = function (cent) {
    var minus = cent < 0;
    var c = Math.abs(Math.round(cent));
    var ganze = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    var rest = ('0' + (c % 100)).slice(-2);
    return (minus ? '−' + NBSP : '') + ganze + ',' + rest + NBSP + '€';
  };
  H.euro = function (wert) {
    return H.euroAusCent(H.cent(wert));
  };
  // Zahl für Eingabefelder: "120,00"
  H.betragText = function (cent) {
    var c = Math.round(cent);
    return (c < 0 ? '-' : '') + Math.floor(Math.abs(c) / 100) + ',' + ('0' + (Math.abs(c) % 100)).slice(-2);
  };
  H.stunden = function (wert) {
    if (typeof wert === 'number') return isFinite(wert) ? Math.round(wert * 10) / 10 : 0;
    // „ca. 3“ oder „3 Std.“: die erste Zahl zählt
    var m = /\d+(?:[.,]\d+)?/.exec(String(wert == null ? '' : wert));
    var n = m ? parseFloat(m[0].replace(',', '.')) : NaN;
    if (!isFinite(n)) return 0;
    return Math.round(n * 10) / 10;
  };
  H.stundenText = function (n) {
    return String(Math.round(n * 10) / 10).replace('.', ',');
  };

  /* Datum als "JJJJ-MM-TT" (so speichert es das Datumsfeld) */
  function teile(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10)) : null;
  }
  function iso(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  H.heute = function () { return iso(new Date()); };
  H.datum = function (wert) {
    var d = teile(wert);
    if (!d) return '';
    return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear();
  };
  H.plusTage = function (wert, tage) {
    var d = teile(wert);
    if (!d) return '';
    d.setDate(d.getDate() + tage);
    return iso(d);
  };
  // Gleicher Tag im Zielmonat; gibt es ihn nicht (31. → Februar), der letzte Tag des Monats
  H.plusMonate = function (wert, monate) {
    var d = teile(wert);
    if (!d) return '';
    var tag = d.getDate();
    var ziel = new Date(d.getFullYear(), d.getMonth() + monate, 1);
    var letzter = new Date(ziel.getFullYear(), ziel.getMonth() + 1, 0).getDate();
    ziel.setDate(Math.min(tag, letzter));
    return iso(ziel);
  };
  H.monatsAnfang = function (wert) {
    var d = teile(wert);
    return d ? iso(new Date(d.getFullYear(), d.getMonth(), 1)) : '';
  };
  H.monatsEnde = function (wert) {
    var d = teile(wert);
    return d ? iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)) : '';
  };
  var MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  H.monatName = function (wert) {
    var d = teile(wert);
    return d ? MONATE[d.getMonth()] + ' ' + d.getFullYear() : '';
  };
  // "2027-02-15" → "2027-0215" (für Nummern wie R-2027-0215-1)
  H.datumKurz = function (wert) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(wert || '');
    return m ? m[1] + '-' + m[2] + m[3] : '';
  };
  H.dateiname = function (text) {
    return String(text || '').replace(/[\/\\:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
  };
})();
