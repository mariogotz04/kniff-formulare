/* Kniff Formulare – Oberfläche
   Drei Ansichten: Start (#/), Bearbeiten (#/d/<id>), Einstellungen (#/einstellungen). */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});
  var H = KF.hilfe;
  var S = KF.speicher;
  var D = KF.dokumente;
  var e = H.e;
  var app = (KF.app = {});
  var wurzel;

  var BILD = {
    zurueck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    rad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    mehr: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  };

  /* ---------- Kleine Helfer der Oberfläche ---------- */

  var meldungZeit = null;
  function meldung(text) {
    var m = document.querySelector('.meldung');
    if (!m) { m = document.createElement('div'); m.className = 'meldung'; m.setAttribute('role', 'status'); document.body.appendChild(m); }
    m.textContent = text;
    m.classList.add('an');
    clearTimeout(meldungZeit);
    meldungZeit = setTimeout(function () { m.classList.remove('an'); }, 3200);
  }

  // knoepfe: [{text, art: 'haupt'|'gefahr'|'', tun: fn}], gibt den Dialog zurück
  function dialog(titel, text, knoepfe, alsListe) {
    var d = document.createElement('dialog');
    var html = '<div class="dialog-innen"><h2>' + e(titel) + '</h2>' + (text ? '<p>' + H.zeilen(text) + '</p>' : '') + '<div class="' + (alsListe ? 'wahl' : 'schluss') + '"></div></div>';
    d.innerHTML = html;
    var reihe = d.querySelector('.wahl, .schluss');
    function zu() { if (d.open) d.close(); d.remove(); }
    knoepfe.forEach(function (k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'knopf' + (k.art ? ' ' + k.art : '');
      b.textContent = k.text;
      b.addEventListener('click', function () { if (!k.offenLassen) zu(); if (k.tun) k.tun(); });
      reihe.appendChild(b);
    });
    d.addEventListener('cancel', function (ev) { ev.preventDefault(); zu(); });
    d.addEventListener('click', function (ev) { if (ev.target === d) zu(); });
    document.body.appendChild(d);
    d.showModal();
    return d;
  }
  function frage(titel, text, jaText, tun, gefahr) {
    dialog(titel, text, [{ text: 'Abbrechen' }, { text: jaText, art: gefahr ? 'gefahr' : 'haupt', tun: tun }]);
  }

  function herunterladen(bytes, name, typ) {
    var blob = new Blob([bytes], { type: typ });
    var adresse = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = adresse;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(adresse); }, 30000);
  }
  function dateiWaehlen(tun) {
    var eingabe = document.createElement('input');
    eingabe.type = 'file';
    eingabe.accept = '.json,application/json';
    eingabe.addEventListener('change', function () {
      var datei = eingabe.files && eingabe.files[0];
      if (!datei) return;
      datei.text().then(function (text) {
        var daten;
        try { daten = JSON.parse(text); } catch (f) { dialog('Das hat nicht geklappt', 'Die Datei lässt sich nicht lesen. Nimm „einstellungen.lokal.json“ oder eine Sicherung aus dieser App.', [{ text: 'Okay', art: 'haupt' }]); return; }
        tun(daten);
      });
    });
    eingabe.click();
  }

  function gehe(ziel) { location.hash = ziel; }
  function typName(dok) {
    if (dok.typ === 'rechnung' && KF.rechnungsArten[dok.art] && dok.art !== 'frei') return KF.rechnungsArten[dok.art].name;
    return KF.typen[dok.typ].name;
  }

  /* ---------- Start ---------- */

  function zeigeStart() {
    var einstDa = S.hatEinstellungen();
    var html = '<header class="leiste"><div class="marke">' + KF.logoSvg('#FFFFFF') + '<span>Formulare</span></div><div class="platz"></div>' +
      '<button type="button" class="knopf rund still" data-a="einst" aria-label="Einstellungen">' + BILD.rad + '</button></header>';
    html += '<main class="seite"><h1 class="gross">Was brauchst du<span class="punkt">?</span></h1>' +
      '<p class="unter">Such dir ein Dokument aus, füll die Felder aus und speicher es als PDF.</p>';
    if (!einstDa) {
      html += '<div class="hinweis-karte"><p><strong>Zuerst deine Daten laden.</strong> Absender und Preise kommen aus deiner Einstellungsdatei in iCloud. Sie bleiben danach nur auf diesem Gerät.</p><button type="button" class="knopf haupt" data-a="einst">Einstellungen öffnen</button></div>';
    }
    html += '<h2 class="abschnitt-titel">Neu</h2><div class="tafeln">';
    ['kicheck', 'angebot', 'referenz', 'uebergabe', 'rechnung', 'erinnerung'].forEach(function (typ) {
      html += '<button type="button" class="tafel" data-neu="' + typ + '"><strong>' + e(KF.typen[typ].lang) + '</strong><span>' + e(KF.typen[typ].text) + '</span></button>';
    });
    html += '</div><h2 class="abschnitt-titel">Zuletzt</h2><input type="search" class="suche" placeholder="Betrieb oder Nummer suchen" aria-label="Dokumente durchsuchen"><div id="liste"></div></main>';
    wurzel.innerHTML = html;

    function liste(filter) {
      var alle = S.dokumente();
      var f = (filter || '').trim().toLowerCase();
      if (f) alle = alle.filter(function (d) { return ((d.kunde && d.kunde.betrieb) || '').toLowerCase().indexOf(f) >= 0 || (d.nummer || d.rechnungNr || '').toLowerCase().indexOf(f) >= 0 || typName(d).toLowerCase().indexOf(f) >= 0; });
      var ziel = wurzel.querySelector('#liste');
      if (!alle.length) { ziel.innerHTML = '<p class="leer">' + (f ? 'Nichts gefunden.' : 'Noch keine Dokumente auf diesem Gerät.') + '</p>'; return; }
      ziel.innerHTML = '<div class="zeilen">' + alle.slice(0, 200).map(function (d) {
        return '<button type="button" class="zeile-dok" data-id="' + e(d.id) + '"><span class="kz">' + e(KF.typen[d.typ].kuerzel) + '</span><span class="mitte"><strong>' + e((d.kunde && d.kunde.betrieb) || 'Ohne Betrieb') + '</strong><small>' + e(typName(d)) + (d.nummer || d.rechnungNr ? ' · ' + e(d.nummer || d.rechnungNr) : '') + '</small></span><span class="datum">' + e(H.datum(d.datum)) + '</span></button>';
      }).join('') + '</div>';
    }
    liste('');
    wurzel.querySelector('.suche').addEventListener('input', function (ev) { liste(ev.target.value); });
    wurzel.addEventListener('click', startKlick);
  }
  function startKlick(ev) {
    var z = ev.target.closest('[data-a], [data-neu], [data-id]');
    if (!z) return;
    if (z.getAttribute('data-a') === 'einst') gehe('#/einstellungen');
    else if (z.hasAttribute('data-neu')) {
      var dok = D.neu(z.getAttribute('data-neu'), S.einstellungen());
      S.sichere(dok);
      gehe('#/d/' + dok.id);
    } else if (z.hasAttribute('data-id')) gehe('#/d/' + z.getAttribute('data-id'));
  }

  /* ---------- Bearbeiten ---------- */

  var aktuell = null; // { dok, sicherZeit, malZeit }

  function zeigeDokument(id) {
    var dok = S.dokument(id);
    if (!dok) { gehe('#/'); return; }
    aktuell = { dok: dok };
    var html = '<header class="leiste"><button type="button" class="knopf rund still" data-a="zurueck" aria-label="Zurück zur Übersicht">' + BILD.zurueck + '</button>' +
      '<div class="titel"><strong></strong><small></small></div>' +
      '<button type="button" class="knopf rund still" data-a="mehr" aria-label="Mehr">' + BILD.mehr + '</button>' +
      '<button type="button" class="knopf haupt nur-breit" data-a="pdf">PDF speichern</button></header>' +
      '<div class="umschalter"><button type="button" data-a="felder" aria-pressed="true">Felder</button><button type="button" data-a="vorschau" aria-pressed="false">Vorschau</button></div>' +
      '<div class="werk"><section class="felder"><div class="hinweise" hidden></div><div id="formular"></div></section>' +
      '<section class="vorschau-spalte" aria-label="Vorschau"><div class="vorschau-rahmen"></div></section></div>' +
      '<div class="fusszeile-app"><button type="button" class="knopf haupt" data-a="pdf">PDF speichern</button></div>';
    wurzel.innerHTML = html;
    wurzel.addEventListener('click', dokKlick);
    baueFormular();
    titelSetzen();
    KF.schriftenBereit().then(function () { male(); });
    window.addEventListener('resize', spaeterMalen);
  }

  function titelSetzen() {
    var dok = aktuell.dok;
    wurzel.querySelector('.leiste .titel strong').textContent = (dok.kunde && dok.kunde.betrieb) || 'Neuer Betrieb';
    wurzel.querySelector('.leiste .titel small').textContent = typName(dok) + (dok.nummer || dok.rechnungNr ? ' · ' + (dok.nummer || dok.rechnungNr) : '');
  }

  function baueFormular() {
    var dok = aktuell.dok;
    var einst = S.einstellungen();
    KF.formularBauen(wurzel.querySelector('#formular'), dok, KF.plaene[dok.typ], {
      betriebe: S.betriebe(),
      geaendert: function (pfad, neuAufbauen, alt) {
        if (pfad === 'datum') { D.datumGeaendert(dok, alt, einst); }
        // Festpreis-Rechnung: 7 statt 14 Tage, solange die Frist noch der Standard der alten Art ist
        if (pfad === 'art' && dok.typ === 'rechnung' && dok.datum) {
          var fr = KF.fristen(einst), vorher = alt === 'schluss' ? fr.festpreisTage : fr.zahlungTage, jetzt = dok.art === 'schluss' ? fr.festpreisTage : fr.zahlungTage;
          if (!dok.zahlbarBis || dok.zahlbarBis === H.plusTage(dok.datum, vorher)) dok.zahlbarBis = H.plusTage(dok.datum, jetzt);
        }
        if (pfad === 'art' && dok.typ === 'rechnung' && dok.art === 'monat' && !dok.leistung) {
          D.monatsRechnung(dok, (dok.positionen || []).filter(function (p) { return p.titel; }).map(function (p) { return { titel: p.titel, betrag: p.betrag }; }), dok.datum);
        }
        geaendert(neuAufbauen);
      },
      betriebGewaehlt: function (b) {
        Object.assign(dok.kunde, JSON.parse(JSON.stringify(b)));
        geaendert(true);
        meldung('Daten von ' + b.betrieb + ' eingesetzt');
      },
      eigen: function (art, ziel) {
        if (art === 'bausteine') bausteinFelder(ziel);
        if (art === 'erinnerungTexte') {
          ziel.innerHTML = '<div class="reihe"><button type="button" class="knopf klein">Texte neu aus den Angaben einsetzen</button></div>';
          ziel.querySelector('button').addEventListener('click', function () { D.erinnerungTexte(dok); geaendert(true); });
        }
      },
    });
  }

  function bausteinFelder(ziel) {
    var dok = aktuell.dok;
    var einst = S.einstellungen();
    var stufen = D.stufen(einst);
    var b = einst.bausteine || {};
    var html = '';
    if (!D.hatBausteine(einst)) html += '<div class="tipp" style="margin:0 0 10px">Die Preise kommen aus deiner Einstellungsdatei. Ohne sie trägst du die Beträge von Hand ein.</div>';
    if (stufen.length) {
      // Die zuletzt eingesetzte Stufe bleibt gewählt, sonst macht ein zweiter Tipper auf „Einsetzen“ still einen Referenzbetrieb draus
      var gewaehlt = typeof dok.stufeNr === 'number' && dok.stufeNr < stufen.length ? dok.stufeNr : 0;
      html += '<span class="beschriftung">Anfrage-Assistent</span><div class="reihe"><select aria-label="Preisstufe">' + stufen.map(function (s, i) { return '<option value="' + i + '"' + (i === gewaehlt ? ' selected' : '') + '>' + e(s.name) + '</option>'; }).join('') + '</select><button type="button" class="knopf klein" data-b="anfrage">Einsetzen</button></div>';
    }
    html += '<div class="reihe" style="margin-top:12px">';
    if (b.whatsapp) html += '<button type="button" class="knopf klein" data-b="whatsapp">+ WhatsApp</button>';
    html += '<button type="button" class="knopf klein" data-b="Automatisierung">+ Automatisierung</button><button type="button" class="knopf klein" data-b="Web-App">+ Web-App</button><button type="button" class="knopf klein" data-b="Website">+ Website</button></div>';
    if (b.betreuung && b.betreuung.length) {
      html += '<span class="beschriftung" style="margin-top:14px">Betreuung im Monat</span><div class="reihe">' + b.betreuung.map(function (p) { return '<button type="button" class="knopf klein" data-b="betreuung" data-p="' + e(p) + '">' + e(H.euro(p)) + '</button>'; }).join('') + '</div>';
    }
    if (b.erstesProjekt) html += '<div class="reihe" style="margin-top:12px"><button type="button" class="knopf klein" data-b="erstes">Nachlass für erste Projekte</button></div>';
    ziel.innerHTML = html;
    ziel.addEventListener('click', function (ev) {
      var k = ev.target.closest('[data-b]');
      if (!k) return;
      var art = k.getAttribute('data-b');
      if (art === 'anfrage') D.bausteinAnfrage(dok, einst, parseInt(ziel.querySelector('select').value, 10) || 0);
      else if (art === 'whatsapp') D.bausteinWhatsapp(dok, einst);
      else if (art === 'betreuung') {
        if (!D.projektPosten(dok).length) { meldung('Setz erst das Projekt ein (Automatisierung, Web-App oder Website)'); return; }
        D.bausteinBetreuung(dok, k.getAttribute('data-p'));
      }
      else if (art === 'erstes') {
        if (!D.ersteProjekteGrenze(dok, einst)) { meldung('Trag erst den Festpreis fürs Projekt ein'); return; }
        D.bausteinErstesProjekt(dok, einst);
      } else D.bausteinProjekt(dok, art);
      geaendert(true);
      meldung('Eingesetzt. Prüf die Beträge unter „Einmalig“ und „Jeden Monat“.');
    });
  }

  function geaendert(neuAufbauen) {
    var a = aktuell;
    if (!a) return;
    if (neuAufbauen) baueFormular();
    titelSetzen();
    clearTimeout(a.sicherZeit);
    a.sicherZeit = setTimeout(function () { if (!S.sichere(a.dok)) meldung('Speichern ging nicht: Der Speicher im Browser ist voll oder gesperrt'); }, 400);
    spaeterMalen();
  }
  function spaeterMalen() {
    if (!aktuell) return;
    clearTimeout(aktuell.malZeit);
    aktuell.malZeit = setTimeout(male, 220);
  }

  function male() {
    if (!aktuell) return;
    var rahmen = wurzel.querySelector('.vorschau-rahmen');
    var kasten = wurzel.querySelector('.hinweise');
    if (!rahmen) return;
    var b;
    try { b = KF.beschreibung(aktuell.dok, S.einstellungen(), S.meine()); } catch (fehler) { kasten.hidden = false; kasten.textContent = 'Die Vorschau konnte nicht gebaut werden: ' + fehler.message; return; }
    kasten.hidden = !b.hinweise.length;
    kasten.innerHTML = b.hinweise.map(function (h) { return '<div>' + e(h) + '</div>'; }).join('');
    aktuell.hinweise = b.hinweise;
    if (rahmen.offsetParent === null) return; // Vorschau gerade nicht sichtbar (Handy, Reiter „Felder“)
    var stand = rahmen.parentNode.scrollTop;
    var bank = document.createElement('div');
    bank.style.cssText = 'position:absolute;left:-100000px;top:0;width:210mm';
    document.body.appendChild(bank);
    var blaetter = KF.seitenBauen(bank, b);
    if (blaetter.abgeschnitten) {
      aktuell.hinweise = b.hinweise.concat([KF.hinweisZuLang]);
      kasten.hidden = false;
      kasten.innerHTML = aktuell.hinweise.map(function (h) { return '<div>' + e(h) + '</div>'; }).join('');
    }
    var breite = rahmen.clientWidth;
    var voll = blaetter[0].offsetWidth, hoch = blaetter[0].offsetHeight;
    var faktor = Math.min(1, breite / voll);
    rahmen.innerHTML = '';
    blaetter.forEach(function (blatt) {
      var huelle = document.createElement('div');
      huelle.className = 'vorschau-blatt';
      huelle.style.width = Math.floor(voll * faktor) + 'px';
      huelle.style.height = Math.floor(hoch * faktor) + 'px';
      blatt.style.transform = 'scale(' + faktor + ')';
      huelle.appendChild(blatt);
      rahmen.appendChild(huelle);
    });
    bank.remove();
    rahmen.parentNode.scrollTop = stand;
  }

  function dokKlick(ev) {
    var z = ev.target.closest('[data-a]');
    if (!z || !aktuell) return;
    var a = z.getAttribute('data-a');
    if (a === 'zurueck') { S.sichere(aktuell.dok); gehe('#/'); }
    else if (a === 'pdf') pdfSpeichern();
    else if (a === 'mehr') mehrMenue();
    else if (a === 'felder' || a === 'vorschau') {
      var werk = wurzel.querySelector('.werk');
      werk.classList.toggle('zeigt-vorschau', a === 'vorschau');
      Array.prototype.forEach.call(wurzel.querySelectorAll('.umschalter button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-a') === a)); });
      window.scrollTo(0, 0);
      if (a === 'vorschau') male();
    }
  }

  function mehrMenue() {
    var dok = aktuell.dok;
    var einst = S.einstellungen();
    var knoepfe = D.ziele(dok).map(function (z) {
      return { text: 'Daraus machen: ' + z[1], tun: function () {
        S.sichere(dok);
        var neu = D.daraus(dok, z[0], einst);
        if (!neu) return;
        S.sichere(neu);
        gehe('#/d/' + neu.id);
      } };
    });
    knoepfe.push({ text: 'Kopie anlegen', tun: function () {
      var kopie = JSON.parse(JSON.stringify(dok));
      kopie.id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      kopie.datum = H.heute();
      // Fristen (gültig bis, zahlbar bis) und Nummer ziehen mit dem neuen Datum mit
      D.datumGeaendert(kopie, dok.datum, einst);
      if (dok.typ !== 'erinnerung' && kopie.nummer === dok.nummer) kopie.nummer = S.naechsteNummer(KF.typen[dok.typ].kuerzel, kopie.datum);
      if (kopie.unterschriftAm && kopie.unterschriftAm === dok.datum) kopie.unterschriftAm = kopie.datum;
      if (kopie.unterschriftKunde) kopie.unterschriftKunde = null;
      S.sichere(kopie);
      gehe('#/d/' + kopie.id);
      meldung('Kopie angelegt');
    } });
    knoepfe.push({ text: 'Dokument löschen', art: 'gefahr', tun: function () {
      frage('Dokument löschen?', 'Es verschwindet von diesem Gerät. Ein gespeichertes PDF bleibt, wo es ist.', 'Löschen', function () {
        S.merkeNummer(dok.nummer);
        S.loesche(dok.id);
        aktuell = null;
        gehe('#/');
      }, true);
    } });
    knoepfe.push({ text: 'Schließen', art: 'still' });
    dialog(typName(dok), '', knoepfe, true);
  }

  function pdfSpeichern() {
    var dok = aktuell.dok;
    // Erst das Feld verlassen, in dem gerade getippt wird, dann die Hinweise frisch rechnen:
    // Die Vorschau hinkt beim Tippen einen Moment hinterher, die Rückfrage darf das nicht.
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    S.sichere(dok);
    var frisch = [];
    try { frisch = KF.beschreibung(dok, S.einstellungen(), S.meine()).hinweise || []; } catch (f) { frisch = aktuell.hinweise || []; }
    if ((aktuell.hinweise || []).indexOf(KF.hinweisZuLang) >= 0 && frisch.indexOf(KF.hinweisZuLang) < 0) frisch = frisch.concat([KF.hinweisZuLang]);
    var pflicht = frisch.filter(function (h) { return /fehlt|müssen|noch keine|höher|über den Rand|nicht lesen/.test(h); });
    function los() {
      meldung('PDF wird gebaut …');
      KF.erzeugePdf(dok, S.einstellungen(), S.meine()).then(function (erg) {
        S.merkeNummer(dok.nummer);
        var datei = null;
        try { datei = new File([erg.bytes], erg.name, { type: 'application/pdf' }); } catch (f) { datei = null; }
        var teilbar = datei && navigator.canShare && navigator.canShare({ files: [datei] }) && window.matchMedia('(pointer: coarse)').matches;
        var zusatz = erg.fehlendeZeichen.length ? '\n\nDiese Zeichen kennt die Schrift nicht. Im PDF steht dafür ein leeres Kästchen oder nichts: ' + erg.fehlendeZeichen.join(' ') : '';
        if (teilbar) {
          dialog('PDF ist fertig', erg.name + '\n\nTipp: „In Dateien sichern“ und den Ordner 01 Inbox in iCloud Drive wählen.' + zusatz, [
            { text: 'Herunterladen', tun: function () { herunterladen(erg.bytes, erg.name, 'application/pdf'); } },
            { text: 'Teilen oder sichern', art: 'haupt', tun: function () {
              navigator.share({ files: [datei], title: erg.name }).catch(function (fehler) {
                if (fehler && fehler.name !== 'AbortError') herunterladen(erg.bytes, erg.name, 'application/pdf');
              });
            } },
          ]);
        } else {
          herunterladen(erg.bytes, erg.name, 'application/pdf');
          if (zusatz) dialog('PDF gespeichert', erg.name + zusatz, [{ text: 'Okay', art: 'haupt' }]);
          else meldung('Gespeichert: ' + erg.name);
        }
      }).catch(function (fehler) {
        dialog('Das PDF konnte nicht gebaut werden', String((fehler && fehler.message) || fehler), [{ text: 'Okay', art: 'haupt' }]);
      });
    }
    if (pflicht.length) frage('Noch nicht vollständig', pflicht.join('\n') + '\n\nTrotzdem als PDF speichern?', 'Trotzdem speichern', los);
    else los();
  }

  /* ---------- Einstellungen ---------- */

  var ABSENDER_PLAN = [
    { k: 'firma', l: 'Firma', t: 'text', halb: true, platz: 'Kniff.' },
    { k: 'zusatz', l: 'Zeile neben dem Logo', t: 'text', halb: true, platz: 'KI für Betriebe' },
    { k: 'name', l: 'Dein Name', t: 'text', halb: true },
    { k: 'kontoinhaber', l: 'Kontoinhaber', t: 'text', halb: true },
    { k: 'strasse', l: 'Straße und Hausnummer', t: 'text', halb: true },
    { k: 'ort', l: 'PLZ und Ort', t: 'text', halb: true },
    { k: 'telefon', l: 'Telefon', t: 'text', halb: true },
    { k: 'email', l: 'E-Mail', t: 'text', halb: true },
    { k: 'web', l: 'Website', t: 'text', halb: true },
    { k: 'impressum', l: 'Link zum Impressum', t: 'text', halb: true },
    { k: 'steuernummer', l: 'Steuernummer', t: 'text', halb: true },
    { k: 'iban', l: 'IBAN', t: 'text', halb: true },
    { k: 'unterschriftOrt', l: 'Ort bei deiner Unterschrift', t: 'text', halb: true },
  ];

  function zeigeEinstellungen() {
    var einst = S.einstellungen();
    if (!einst.absender) einst.absender = {};
    var a = einst.absender;
    function punkt(ok, text) { return '<div><span class="' + (ok ? 'ok' : 'fehlt') + '"></span><span>' + e(text) + '</span></div>'; }
    var html = '<header class="leiste"><button type="button" class="knopf rund still" data-a="zurueck" aria-label="Zurück zur Übersicht">' + BILD.zurueck + '</button><div class="titel"><strong>Einstellungen</strong><small>Bleiben nur auf diesem Gerät</small></div></header><main class="seite">';
    html += '<div class="einstell-block"><h2>Deine Einstellungsdatei</h2><p>Absender und Preise liegen in der Datei „einstellungen.lokal.json“ in deinem iCloud-Ordner bei den Formularen. Lade sie einmal pro Gerät.</p><div class="status-liste" style="margin-top:14px">' +
      punkt(!!a.name && !!a.strasse && !!a.ort, a.name && a.strasse && a.ort ? 'Absender: ' + a.name : 'Absender fehlt oder ist unvollständig') +
      punkt(D.hatBausteine(einst), D.hatBausteine(einst) ? 'Preise sind geladen' : 'Preise sind nicht geladen') +
      punkt(!!a.steuernummer, a.steuernummer ? 'Steuernummer ist eingetragen' : 'Steuernummer fehlt (muss auf jede Rechnung)') +
      punkt(!!a.iban, a.iban ? 'IBAN ist eingetragen' : 'IBAN fehlt') +
      '</div><div class="reihe"><button type="button" class="knopf haupt" data-a="laden">Datei laden</button><button type="button" class="knopf" data-a="speichern">Als Datei speichern</button></div></div>';
    html += '<div class="einstell-block"><h2>Absender</h2><p>Steht in Kopf und Fuß der Dokumente. Änderungen gelten sofort auf diesem Gerät.</p><div class="innen" id="absender"></div></div>';
    html += '<div class="einstell-block"><h2>Deine Unterschrift</h2><p>Einmal unterschreiben, dann setzt die App sie in Angebot, Referenz-Vereinbarung und Übergabeprotokoll ein.</p><div class="unterschrift-zeige" style="margin-top:14px"></div><div class="reihe"><button type="button" class="knopf" data-a="unterschreiben">Unterschreiben</button><button type="button" class="knopf still gefahr" data-a="unterschrift-weg">Entfernen</button></div></div>';
    html += '<div class="einstell-block"><h2>Sicherung</h2><p>Dokumente und Betriebe liegen nur auf diesem Gerät. Mit einer Sicherung nimmst du sie mit aufs andere Gerät. Leg die Datei in iCloud ab, nicht in einen geteilten Ordner.</p><div class="reihe"><button type="button" class="knopf" data-a="sichern">Sicherung speichern</button><button type="button" class="knopf" data-a="sicherung-laden">Sicherung laden</button></div></div>';
    html += '<div class="einstell-block"><h2>Alles auf diesem Gerät löschen</h2><p>Entfernt Einstellungen, Dokumente, Betriebe und deine Unterschrift aus diesem Browser.</p><div class="reihe"><button type="button" class="knopf gefahr" data-a="alles-weg">Alles löschen</button></div></div></main>';
    wurzel.innerHTML = html;
    var feldZiel = wurzel.querySelector('#absender');
    // Felder des Absenders mit dem Formularbauer, ohne aufklappbare Gruppe
    var hilfsZiel = document.createElement('div');
    KF.formularBauen(hilfsZiel, a, [{ titel: 'x', offen: true, felder: ABSENDER_PLAN }], {
      geaendert: function () { S.setzeEinstellungen(einst); },
      eigen: function () {},
    });
    var innen = hilfsZiel.querySelector('.innen');
    while (innen.firstChild) feldZiel.appendChild(innen.firstChild);
    var zeige = wurzel.querySelector('.unterschrift-zeige');
    var bild = KF.unterschriftSvg(S.meine());
    if (bild) zeige.innerHTML = bild; else { zeige.classList.add('leer-feld'); zeige.textContent = 'noch keine Unterschrift'; }
    wurzel.querySelector('[data-a="unterschrift-weg"]').hidden = !bild;
    wurzel.addEventListener('click', einstKlick);
  }

  function einstKlick(ev) {
    var z = ev.target.closest('[data-a]');
    if (!z) return;
    var a = z.getAttribute('data-a');
    if (a === 'zurueck') gehe('#/');
    else if (a === 'laden') dateiWaehlen(function (daten) {
      if (!daten || typeof daten !== 'object' || !daten.absender) { dialog('Das ist nicht die richtige Datei', 'In der Datei fehlt der Abschnitt „absender“. Nimm die Datei „einstellungen.lokal.json“.', [{ text: 'Okay', art: 'haupt' }]); return; }
      S.setzeEinstellungen(daten);
      zeige();
      meldung('Einstellungen geladen');
    });
    else if (a === 'speichern') herunterladen(new TextEncoder().encode(JSON.stringify(S.einstellungen(), null, 2)), 'einstellungen.lokal.json', 'application/json');
    else if (a === 'unterschreiben') KF.unterschreiben('Deine Unterschrift', function (u) { S.setzeMeine(u); zeige(); });
    else if (a === 'unterschrift-weg') { S.setzeMeine(null); zeige(); }
    else if (a === 'sichern') herunterladen(new TextEncoder().encode(JSON.stringify(S.sicherung())), 'Kniff Formulare Sicherung ' + H.heute() + '.lokal.json', 'application/json');
    else if (a === 'sicherung-laden') dateiWaehlen(function (daten) {
      try { var neu = S.ladeSicherung(daten); meldung(neu + (neu === 1 ? ' neues Dokument' : ' neue Dokumente') + ' geladen'); }
      catch (fehler) { dialog('Das hat nicht geklappt', fehler.message, [{ text: 'Okay', art: 'haupt' }]); }
    });
    else if (a === 'alles-weg') frage('Wirklich alles löschen?', 'Einstellungen, Dokumente, Betriebe und deine Unterschrift verschwinden von diesem Gerät. Das lässt sich nicht rückgängig machen. Gespeicherte PDFs und Dateien in iCloud bleiben.', 'Alles löschen', function () { S.allesLoeschen(); zeige(); meldung('Alles gelöscht'); }, true);
  }

  /* ---------- Wechsel der Ansichten ---------- */

  function zeige() {
    if (aktuell) { clearTimeout(aktuell.sicherZeit); clearTimeout(aktuell.malZeit); S.sichere(aktuell.dok); }
    aktuell = null;
    window.removeEventListener('resize', spaeterMalen);
    // frisches Wurzel-Element, damit alte Klick-Empfänger verschwinden
    var neu = wurzel.cloneNode(false);
    wurzel.parentNode.replaceChild(neu, wurzel);
    wurzel = neu;
    Array.prototype.forEach.call(document.querySelectorAll('dialog'), function (d) { d.remove(); });
    var h = location.hash || '#/';
    var m = /^#\/d\/(.+)$/.exec(h);
    window.scrollTo(0, 0);
    if (m) zeigeDokument(decodeURIComponent(m[1]));
    else if (h === '#/einstellungen') zeigeEinstellungen();
    else zeigeStart();
  }

  app.start = function () {
    wurzel = document.getElementById('app');
    window.addEventListener('hashchange', zeige);
    window.addEventListener('pagehide', function () { if (aktuell) S.sichere(aktuell.dok); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && aktuell) S.sichere(aktuell.dok); });
    zeige();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  };
})();
