/* Kniff Formulare – Dokumente anlegen und umwandeln
   - neu(typ): leeres Dokument mit Startwerten und Texten
   - Bausteine fürs Angebot (Preise kommen aus den Einstellungen, nicht aus diesem Code)
   - daraus(dok, ziel): aus einem Angebot wird Rechnung, Übergabeprotokoll usw. */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});
  var H = KF.hilfe;
  var D = (KF.dokumente = {});

  function kopie(wert) { return JSON.parse(JSON.stringify(wert)); }
  function neueId() { return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function leererKunde() { return { betrieb: '', name: '', vorname: '', strasse: '', ort: '' }; }

  var TEXTE = {
    anfrageLeistung: [
      'Anfragen aus E-Mail und dem Formular auf deiner Website landen an einer Stelle.',
      'Die KI fasst jede Anfrage kurz zusammen und sortiert nach Dringlichkeit.',
      'Zu jeder Anfrage gibt’s einen Antwortvorschlag. Raus geht nur, was du freigibst.',
      'Jede Woche eine Übersicht.',
      'Einweisung bei der Übergabe.',
    ],
    anfrageBetreuung: [
      'Läuft auf meinem Server, inklusive KI-Kosten bis 500 Anfragen im Monat.',
      'Ich schau, ob alles läuft.',
      'Kleine Anpassungen bis etwa 30 Minuten im Monat.',
      'Antwort innerhalb von 1 bis 2 Werktagen.',
    ],
    anfrageNicht: ['Anbindung an Branchensoftware', 'Terminbuchung', 'Chatbot auf der Website'],
    projektBetreuung: [
      'Läuft auf meinem Server, mit Updates und Backups.',
      'Ich schau, ob alles läuft.',
      'Kleine Anpassungen bis etwa 15 Minuten im Monat.',
      'Antwort innerhalb von 1 bis 2 Werktagen.',
    ],
    website: [
      'Neue Website für deinen Betrieb, schnell und am Handy gut lesbar.',
      'So aufgebaut, dass Google und KI-Suchen sie lesen können.',
      'Kontakt per Anruf, WhatsApp oder Formular.',
      'Die Website gehört dir.',
    ],
    referenzGibst: [
      'Einen kurzen Erfahrungsbericht in deinen eigenen Worten.',
      'Ein paar Zahlen vorher und nachher, z. B. geschätzte Stunden pro Woche und wie schnell Anfragen beantwortet werden.',
      'Ein Feedback-Gespräch nach 4 Wochen.',
      'Ich darf deinen Betrieb als Referenz nennen, mit Name und Logo auf meiner Website und auf Instagram.',
    ],
    // Ohne Anfrage-Assistent passt der Halbsatz zu den Anfragen nicht
    referenzZahlenOhneAnfragen: 'Ein paar Zahlen vorher und nachher, z. B. geschätzte Stunden pro Woche.',
    referenzEinleitung: {
      anfrage: 'du bist einer der ersten drei Betriebe, mit denen ich Kniff aufbau. Dafür bekommst du besondere Bedingungen, und ich bekomm deine ehrliche Rückmeldung. Hier steht, was wir ausmachen.',
      projekt: 'dein Projekt ist eines meiner ersten drei. Dafür bekommst du besondere Bedingungen, und ich bekomm deine ehrliche Rückmeldung. Hier steht, was wir ausmachen.',
      neutral: 'du gehörst zu den ersten Betrieben, mit denen ich Kniff aufbau. Dafür bekommst du besondere Bedingungen, und ich bekomm deine ehrliche Rückmeldung. Hier steht, was wir ausmachen.',
    },
    referenzSonst: [
      'Kundendaten zeige ich nie.',
      'Du kannst die Nennung als Referenz jederzeit zurückziehen. Ab dann nenn ich deinen Betrieb nicht mehr.',
    ],
  };
  D.texte = TEXTE;

  /* ---------- Neues Dokument ---------- */

  D.neu = function (typ, einst) {
    var heute = H.heute();
    var f = KF.fristen(einst);
    var dok = { id: neueId(), typ: typ, datum: heute, kunde: leererKunde(), anrede: '', mitMeiner: true };
    dok.nummer = KF.speicher.naechsteNummer(KF.typen[typ].kuerzel, heute);
    if (typ === 'angebot') {
      dok.gueltigBis = H.plusTage(heute, f.angebotTage);
      dok.betreff = '';
      dok.einleitung = 'danke für das Gespräch. Hier ist mein Angebot.';
      dok.preisWort = 'Festpreis';
      dok.einmalig = [];
      dok.nachlass = { aktiv: false, titel: '', text: '', betrag: '' };
      dok.nachlass2 = { aktiv: false, titel: '', text: '', betrag: '' };
      dok.monatlich = [];
      dok.einstieg = { aktiv: false, gratisMonate: 0, monate: 0, preis: '' };
      dok.gruppen = [];
      dok.nichtDrin = '';
      dok.referenz = false;
      dok.referenzAnfrage = false;
      dok.mengenRegel = false;
      dok.zusatz = '';
    } else if (typ === 'rechnung') {
      dok.art = 'frei';
      dok.betreff = '';
      dok.einleitung = 'danke für den Auftrag. Hier ist die Rechnung.';
      dok.leistung = '';
      dok.zahlbarBis = H.plusTage(heute, f.zahlungTage);
      dok.positionen = [{ titel: '', text: '', betrag: '' }];
      dok.abzuege = [];
      dok.gruss = 'Danke für dein Vertrauen. Wenn was hakt, meld dich einfach.';
      dok.angebotNr = '';
    } else if (typ === 'erinnerung') {
      dok.nummer = '';
      dok.rechnungNr = '';
      dok.rechnungDatum = '';
      dok.betrag = '';
      dok.faelligAm = '';
      dok.neueFrist = H.plusTage(heute, f.erinnerungTage);
      erinnerungTexte(dok);
    } else if (typ === 'kicheck') {
      dok.gespraechAm = heute;
      dok.einleitung = 'danke für deine Zeit. Hier steht, wo bei euch jede Woche Zeit draufgeht und was sich davon anzupacken lohnt.';
      dok.fresser = [{ was: '', stunden: '', hilftArt: '', hilft: '' }, { was: '', stunden: '', hilftArt: '', hilft: '' }, { was: '', stunden: '', hilftArt: '', hilft: '' }];
      dok.sparbar = '';
      dok.nichts = '';
      dok.empfehlung = '';
      dok.schritt = 'Wenn du magst, schick ich dir ein Angebot mit Festpreis. Meld dich einfach.';
    } else if (typ === 'referenz') {
      dok.angebotNr = '';
      dok.einleitung = TEXTE.referenzEinleitung.anfrage;
      dok.bekommst = referenzBekommst(einst).join('\n');
      dok.gibst = TEXTE.referenzGibst.join('\n');
      dok.clip = false;
      dok.clipAus = false;
      dok.sonst = TEXTE.referenzSonst.join('\n');
      dok.ortKunde = '';
      dok.unterschriftAm = heute;
      dok.unterschriftKunde = null;
    } else if (typ === 'uebergabe') {
      dok.loesung = '';
      dok.angebotNr = '';
      dok.start = heute;
      dok.hatMonat = true;
      dok.einleitung = 'ab heute läuft deine Lösung. Hier steht, was übergeben ist und was ab jetzt gilt.';
      dok.funktionen = [];
      dok.einweisung = false;
      dok.bemerkung = '';
      dok.ortKunde = '';
      dok.unterschriftAm = heute;
      dok.unterschriftKunde = null;
    }
    if (typ === 'angebot') { dok.ortKunde = ''; dok.unterschriftAm = heute; dok.unterschriftKunde = null; }
    return dok;
  };

  /* Daten, die vom Dokumentdatum abhängen. Ändert sich das Datum, ziehen sie mit,
     solange sie noch auf dem Wert stehen, den die App aus dem alten Datum berechnet hatte. */
  D.datumGeaendert = function (dok, altesDatum, einst) {
    var f = KF.fristen(einst);
    function mit(feld, tage) {
      if (!dok[feld] || dok[feld] === H.plusTage(altesDatum, tage)) dok[feld] = H.plusTage(dok.datum, tage);
    }
    if (dok.typ === 'angebot') mit('gueltigBis', f.angebotTage);
    if (dok.typ === 'rechnung') mit('zahlbarBis', dok.art === 'schluss' ? f.festpreisTage : f.zahlungTage);
    if (dok.typ === 'erinnerung') mit('neueFrist', f.erinnerungTage);
    var kuerzel = KF.typen[dok.typ].kuerzel;
    if (dok.typ !== 'erinnerung' && dok.nummer && dok.nummer.indexOf(kuerzel + '-' + H.datumKurz(altesDatum) + '-') === 0) {
      dok.nummer = KF.speicher.naechsteNummer(kuerzel, dok.datum);
    }
  };

  function erinnerungTexte(dok) {
    dok.text1 = 'vielleicht ist sie dir durchgerutscht: Die Rechnung ' + (dok.rechnungNr || '…') + ' vom ' + (H.datum(dok.rechnungDatum) || '…') + ' über ' + H.euro(dok.betrag) + ' war am ' + (H.datum(dok.faelligAm) || '…') + ' fällig. Bei mir ist noch nichts angekommen.';
    dok.text2 = 'Hast du schon überwiesen, vergiss diese Nachricht einfach. Und wenn mit der Rechnung was nicht passt, ruf mich kurz an.';
    dok.gruss = 'Danke dir.';
  }
  D.erinnerungTexte = erinnerungTexte;

  // Texte „Was du bekommst“ aus der Referenz-Stufe der Einstellungen
  function referenzBekommst(einst) {
    var b = einst && einst.bausteine && einst.bausteine.anfrageAssistent;
    var stufe = b && (b.stufen || []).filter(function (s) { return s.referenz; })[0];
    if (!b || !stufe) return [];
    var zeilen = [];
    var voll = H.cent(b.einrichtung), fest = H.cent(stufe.einrichtung);
    zeilen.push(fest === 0 ? 'Die Einrichtung kostet dich nichts (statt ' + H.euroAusCent(voll) + ').' : 'Die Einrichtung kostet dich ' + H.euroAusCent(fest) + ' statt ' + H.euroAusCent(voll) + '.');
    var st = stufe.einstieg;
    if (st) {
      if (st.gratisMonate) zeilen.push(st.gratisMonate === 1 ? 'Der erste Monat ist gratis.' : 'Die ersten ' + st.gratisMonate + ' Monate sind gratis.');
      zeilen.push('Danach zahlst du ' + st.monate + ' Monate lang je ' + H.euro(st.preis) + ' statt ' + H.euro(b.monat) + ' im Monat.');
    }
    zeilen.push('Die WhatsApp-Erweiterung gibt’s ohne Aufpreis, wenn du sie nutzt.');
    return zeilen;
  }

  /* ---------- Bausteine fürs Angebot ---------- */

  function bausteine(einst) { return (einst && einst.bausteine) || {}; }
  D.stufen = function (einst) {
    var b = bausteine(einst).anfrageAssistent;
    return (b && b.stufen) || [];
  };
  D.hatBausteine = function (einst) {
    return !!bausteine(einst).anfrageAssistent;
  };

  function setzeGruppe(dok, titel, punkte) {
    var gefunden = false;
    dok.gruppen = (dok.gruppen || []).map(function (g) {
      if (g.titel === titel) { gefunden = true; return { titel: titel, punkte: punkte.join('\n') }; }
      return g;
    });
    if (!gefunden) dok.gruppen.push({ titel: titel, punkte: punkte.join('\n') });
  }
  function setzePosten(liste, titel, eintrag) {
    var gefunden = false;
    var neu = (liste || []).map(function (p) {
      if (p.titel === titel) { gefunden = true; return eintrag; }
      return p;
    });
    if (!gefunden) neu.push(eintrag);
    return neu;
  }

  var T_EINRICHTUNG = 'Einrichtung Anfrage-Assistent';
  var T_WA_EINMAL = 'Erweiterung WhatsApp';
  var T_WA_MONAT = 'WhatsApp';
  var T_BETREUUNG = 'Betreuung';
  var T_BETREUUNG_ANFRAGE = 'Betreuung Anfrage-Assistent';
  var T_ERSTE = 'Nachlass für erste Projekte';
  var LEER_NACHLASS = { aktiv: false, titel: '', text: '', betrag: '' };
  D.titelErsteProjekte = T_ERSTE;

  function hatAnfrage(dok) {
    return (dok.einmalig || []).some(function (p) { return p.titel === T_EINRICHTUNG; });
  }
  // Einmalige Posten, die nicht zum Anfrage-Assistenten gehören (Web-App, Automatisierung, Website …)
  function projektPosten(dok) {
    return (dok.einmalig || []).filter(function (p) { return (p.titel || H.cent(p.betrag)) && p.titel !== T_EINRICHTUNG && p.titel !== T_WA_EINMAL; });
  }
  D.projektPosten = projektPosten;
  function projektName(dok) {
    var erster = projektPosten(dok)[0];
    var titel = erster ? erster.titel || '' : '';
    var art = ['Automatisierung', 'Web-App', 'Website'].filter(function (a) { return titel.indexOf(a) === 0; })[0];
    return art || 'Projekt';
  }
  function gibtTitel(liste, titel) {
    return (liste || []).some(function (p) { return p.titel === titel; });
  }
  // Benennt einen Monatsposten und die gleichnamige Gruppe unter „Was drin ist“ um
  function umbenennen(dok, alt, neu) {
    (dok.monatlich || []).forEach(function (p) { if (p.titel === alt) p.titel = neu; });
    (dok.gruppen || []).forEach(function (g) { if (g.titel === alt) g.titel = neu; });
  }
  function hatWhatsapp(dok) {
    if (gibtTitel(dok.einmalig, T_WA_EINMAL) || gibtTitel(dok.monatlich, T_WA_MONAT)) return true;
    return (dok.gruppen || []).some(function (g) { return g.titel === 'Anfrage-Assistent' && /WhatsApp/.test(g.punkte || ''); });
  }

  D.bausteinAnfrage = function (dok, einst, stufeNr) {
    var b = bausteine(einst).anfrageAssistent;
    if (!b) return false;
    var stufe = (b.stufen || [])[stufeNr] || { einrichtung: b.einrichtung };
    var voll = H.cent(b.einrichtung), fest = H.cent(stufe.einrichtung);
    var mitWhatsapp = hatWhatsapp(dok);
    var warDa = hatAnfrage(dok);
    dok.monatlich = (dok.monatlich || []).filter(function (p) { return p.titel; });
    // Steht schon eine Betreuung fürs Projekt drin, bekommt sie einen eigenen Namen, damit sie nicht überschrieben wird
    if (!warDa && gibtTitel(dok.monatlich, T_BETREUUNG)) umbenennen(dok, T_BETREUUNG, T_BETREUUNG + ' ' + projektName(dok));
    var andereBetreuung = dok.monatlich.some(function (p) { return p.titel !== T_BETREUUNG_ANFRAGE && (p.titel || '').indexOf(T_BETREUUNG + ' ') === 0; });
    var betreuungTitel = andereBetreuung || gibtTitel(dok.monatlich, T_BETREUUNG_ANFRAGE) ? T_BETREUUNG_ANFRAGE : T_BETREUUNG;
    // Ein Nachlass für erste Projekte bleibt neben dem Stufen-Nachlass stehen
    if (dok.nachlass && dok.nachlass.aktiv && dok.nachlass.titel === T_ERSTE) dok.nachlass2 = dok.nachlass;
    // Kommt ein Projekt dazu, heißt die Summe „Festpreis“: „Einrichtung“ passt nur zum Anfrage-Assistenten allein
    dok.preisWort = projektPosten(dok).length ? 'Festpreis' : 'Einrichtung';
    if (!dok.betreff) dok.betreff = 'Anfrage-Assistent' + (dok.kunde.betrieb ? ' für ' + dok.kunde.betrieb : '');
    dok.einmalig = setzePosten((dok.einmalig || []).filter(function (p) { return p.titel; }), T_EINRICHTUNG, {
      titel: T_EINRICHTUNG,
      text: 'E-Mail und Formular der Website an einer Stelle, mit Antwortvorschlägen und Wochenübersicht. Was genau drin ist, steht unter „Was drin ist“.',
      betrag: H.betragText(voll),
    });
    dok.nachlass = fest < voll
      ? { aktiv: true, titel: stufe.nachlassTitel || 'Nachlass', text: stufe.nachlassText || '', betrag: H.betragText(voll - fest) }
      : kopie(LEER_NACHLASS);
    dok.monatlich = setzePosten(dok.monatlich, betreuungTitel, {
      titel: betreuungTitel,
      text: 'Ich halt alles am Laufen, inklusive KI-Kosten bis 500 Anfragen im Monat und kleiner Anpassungen.',
      betrag: H.betragText(H.cent(b.monat)),
    });
    dok.einstieg = stufe.einstieg
      ? { aktiv: true, gratisMonate: stufe.einstieg.gratisMonate || 0, monate: stufe.einstieg.monate || 0, preis: H.betragText(H.cent(stufe.einstieg.preis)) }
      : { aktiv: false, gratisMonate: 0, monate: 0, preis: '' };
    var ersteProjekte = !!(dok.nachlass2 && dok.nachlass2.aktiv && dok.nachlass2.titel === T_ERSTE);
    dok.referenz = !!stufe.referenz || ersteProjekte;
    dok.referenzAnfrage = !!stufe.referenz;
    dok.stufeNr = stufeNr || 0;
    dok.mengenRegel = true;
    setzeGruppe(dok, 'Anfrage-Assistent', TEXTE.anfrageLeistung);
    setzeGruppe(dok, betreuungTitel, TEXTE.anfrageBetreuung);
    var nicht = H.liste(dok.nichtDrin);
    TEXTE.anfrageNicht.forEach(function (p) { if (nicht.indexOf(p) < 0) nicht.push(p); });
    dok.nichtDrin = nicht.join('\n');
    // WhatsApp zieht mit der Stufe mit: Referenzbetriebe zahlen keinen Aufpreis, alle anderen schon
    if (mitWhatsapp) {
      dok.einmalig = dok.einmalig.filter(function (p) { return p.titel !== T_WA_EINMAL; });
      dok.monatlich = dok.monatlich.filter(function (p) { return p.titel !== T_WA_MONAT; });
      D.bausteinWhatsapp(dok, einst);
    }
    return true;
  };

  D.bausteinWhatsapp = function (dok, einst) {
    var w = bausteine(einst).whatsapp;
    if (!w) return false;
    var zeile = 'Anfragen per WhatsApp landen mit im Assistenten. Die Gebühren von Meta (der Firma hinter WhatsApp) gebe ich 1:1 weiter.';
    // Ohne Aufpreis nur für Referenzbetriebe des Anfrage-Assistenten, nicht für „erste Projekte“
    var frei = typeof dok.referenzAnfrage === 'boolean' ? dok.referenzAnfrage : !!dok.referenz;
    if (frei) {
      var g = (dok.gruppen || []).filter(function (x) { return x.titel === 'Anfrage-Assistent'; })[0];
      var punkt = 'Anfragen per WhatsApp sind für dich ohne Aufpreis dabei. Die Gebühren von Meta (der Firma hinter WhatsApp) gebe ich 1:1 weiter.';
      if (g) { if (g.punkte.indexOf('WhatsApp') < 0) g.punkte = g.punkte + '\n' + punkt; }
      else setzeGruppe(dok, 'Anfrage-Assistent', [punkt]);
      return true;
    }
    dok.einmalig = setzePosten(dok.einmalig, T_WA_EINMAL, { titel: T_WA_EINMAL, text: zeile, betrag: H.betragText(H.cent(w.einrichtung)) });
    dok.monatlich = setzePosten(dok.monatlich, T_WA_MONAT, { titel: T_WA_MONAT, text: 'WhatsApp läuft mit über meinen Server.', betrag: H.betragText(H.cent(w.monat)) });
    return true;
  };

  // art: 'Automatisierung', 'Web-App' oder 'Website'
  D.bausteinProjekt = function (dok, art) {
    dok.preisWort = 'Festpreis';
    if (!projektPosten(dok).length) umbenennen(dok, T_BETREUUNG + ' Projekt', T_BETREUUNG + ' ' + art);
    if (!dok.betreff) dok.betreff = art + (dok.kunde.betrieb ? ' für ' + dok.kunde.betrieb : '');
    dok.einmalig = (dok.einmalig || []).filter(function (p) { return p.titel; });
    // Ein zweiter Tipper auf denselben Baustein darf nichts doppelt anlegen und nichts leeren
    if (!dok.einmalig.some(function (p) { return p.titel === art; })) dok.einmalig.push({ titel: art, text: 'Was genau drin ist, steht unter „Was drin ist“.', betrag: '' });
    var gibtGruppe = (dok.gruppen || []).some(function (g) { return g.titel === art; });
    if (art === 'Website') {
      if (!gibtGruppe) setzeGruppe(dok, 'Website', TEXTE.website);
      var nicht = H.liste(dok.nichtDrin);
      if (nicht.indexOf('Rechtsberatung zu Impressum und Datenschutz') < 0) nicht.push('Rechtsberatung zu Impressum und Datenschutz');
      dok.nichtDrin = nicht.join('\n');
    } else if (!gibtGruppe) {
      setzeGruppe(dok, art, []);
    }
    return true;
  };

  D.bausteinBetreuung = function (dok, preis) {
    dok.monatlich = (dok.monatlich || []).filter(function (p) { return p.titel; });
    var titel = T_BETREUUNG;
    if (hatAnfrage(dok)) {
      // Neben dem Anfrage-Assistenten bekommen beide Betreuungen einen eigenen Namen, sonst überschreibt eine die andere
      umbenennen(dok, T_BETREUUNG, T_BETREUUNG_ANFRAGE);
      titel = T_BETREUUNG + ' ' + projektName(dok);
    } else {
      var schonDa = dok.monatlich.filter(function (p) { return (p.titel || '').indexOf(T_BETREUUNG) === 0; })[0];
      if (schonDa) titel = schonDa.titel;
    }
    dok.monatlich = setzePosten(dok.monatlich, titel, {
      titel: titel,
      text: 'Läuft auf meinem Server, mit Updates und Backups. Ich schau, ob alles läuft.',
      betrag: H.betragText(H.cent(preis)),
    });
    setzeGruppe(dok, titel, TEXTE.projektBetreuung);
    return true;
  };

  // Nachlass „erste Projekte“: bis zum eingestellten Anteil, höchstens der eingestellte Betrag
  D.bausteinErstesProjekt = function (dok, einst) {
    var ep = bausteine(einst).erstesProjekt;
    if (!ep) return false;
    // Nur auf die Projekt-Posten, nicht auf die Einrichtung des Anfrage-Assistenten (die hat ihre eigene Stufe)
    var nachlass = D.ersteProjekteGrenze(dok, einst);
    if (!nachlass) return false;
    var eintrag = {
      aktiv: true,
      titel: T_ERSTE,
      text: 'Dein Projekt ist eines meiner ersten drei. Dafür gibt’s einen Nachlass, und ich darf deinen Betrieb als Referenz nennen.',
      betrag: H.betragText(nachlass),
    };
    var stufenNachlass = hatAnfrage(dok) && dok.nachlass && dok.nachlass.aktiv && dok.nachlass.titel !== T_ERSTE;
    if (hatAnfrage(dok)) {
      dok.nachlass2 = eintrag;
      if (!stufenNachlass) dok.nachlass = kopie(LEER_NACHLASS);
    } else {
      dok.nachlass = eintrag;
      if (dok.nachlass2 && dok.nachlass2.titel === T_ERSTE) dok.nachlass2 = kopie(LEER_NACHLASS);
    }
    dok.referenz = true;
    return true;
  };
  // Höchster Nachlass für erste Projekte in Cent: Anteil an den Projekt-Posten, gedeckelt. Abgerundet, damit es nie mehr als der Anteil wird.
  D.ersteProjekteGrenze = function (dok, einst) {
    var ep = bausteine(einst).erstesProjekt;
    if (!ep) return 0;
    var summe = projektPosten(dok).reduce(function (s, p) { return s + H.cent(p.betrag); }, 0);
    return Math.max(0, Math.min(Math.floor(summe * (ep.prozent || 0) / 100), H.cent(ep.hoechstens)));
  };

  /* ---------- Aus einem Dokument das nächste machen ---------- */

  D.ziele = function (dok) {
    if (dok.typ === 'angebot') {
      var s = KF.angebotSummen(dok);
      var ziele = [];
      // Festpreis: eine Rechnung, wenn alles fertig ist (seit 18.12.2026). Anzahlung nur noch, wenn sie extra ausgemacht ist.
      if (s.fest > 0) ziele.push(['rechnung-schluss', 'Rechnung (alles fertig)']);
      if (s.monatlich.length) ziele.push(['rechnung-monat', 'Monatsrechnung']);
      if (s.fest > 0) ziele.push(['rechnung-anzahlung', 'Anzahlung (nur wenn ausgemacht)']);
      ziele.push(['uebergabe', 'Übergabeprotokoll']);
      if (dok.referenz) ziele.push(['referenz', 'Referenz-Vereinbarung']);
      return ziele;
    }
    if (dok.typ === 'rechnung') return [['erinnerung', 'Zahlungserinnerung']].concat(dok.art === 'monat' ? [['rechnung-monat-naechster', 'Rechnung für den nächsten Monat']] : []);
    if (dok.typ === 'kicheck') return [['angebot', 'Angebot']];
    return [];
  };

  D.daraus = function (dok, ziel, einst) {
    var f = KF.fristen(einst);
    var heute = H.heute();
    var neu;
    function uebernimmKunde(n) { n.kunde = kopie(dok.kunde || leererKunde()); n.anrede = dok.anrede || ''; return n; }

    if (ziel === 'angebot') {
      return uebernimmKunde(D.neu('angebot', einst));
    }
    if (ziel === 'rechnung-anzahlung' || ziel === 'rechnung-schluss' || ziel === 'rechnung-monat') {
      var s = KF.angebotSummen(dok);
      neu = uebernimmKunde(D.neu('rechnung', einst));
      neu.angebotNr = dok.nummer || '';
      var wort = dok.preisWort || 'Festpreis';
      var haupt = s.einmalig.length === 1 ? s.einmalig[0].titel : (dok.nummer ? 'Angebot ' + dok.nummer : (dok.betreff || wort));
      if (ziel === 'rechnung-anzahlung') {
        var haelfte = Math.round(s.fest / 2);
        neu.art = 'anzahlung';
        neu.betreff = 'Anzahlung · ' + haupt;
        neu.einleitung = 'danke für den Auftrag. Wie ausgemacht kommt hier die Rechnung über die erste Hälfte.';
        neu.merke = 'Eine Anzahlung steht nicht mehr in den Bedingungen deiner Angebote. Schick sie nur, wenn ihr sie extra ausgemacht habt.';
        neu.leistung = '';
        neu.positionen = [{
          titel: 'Anzahlung 50\u00a0%: ' + haupt,
          text: 'Laut Angebot ' + (dok.nummer || '') + ': ' + wort + ' ' + H.euroAusCent(s.fest) + ', die Hälfte bei Auftrag.',
          betrag: H.betragText(haelfte),
        }];
      } else if (ziel === 'rechnung-schluss') {
        // Anzahlungsrechnung zu diesem Angebot suchen (gibt es nur, wenn eine extra ausgemacht war)
        var anz = KF.speicher.dokumente().filter(function (d) { return d.typ === 'rechnung' && d.art === 'anzahlung' && d.angebotNr && d.angebotNr === dok.nummer; })[0];
        neu.art = 'schluss';
        neu.betreff = (anz ? 'Schlussrechnung · ' : '') + haupt;
        neu.einleitung = anz ? 'alles ist fertig. Hier ist die Schlussrechnung. Sobald sie bezahlt ist, schalte ich alles live.' : 'alles ist fertig. Hier ist die Rechnung. Sobald sie bezahlt ist, schalte ich alles live.';
        neu.leistung = 'Fertigstellung am ' + H.datum(heute);
        neu.zahlbarBis = H.plusTage(heute, f.festpreisTage);
        neu.positionen = s.einmalig.map(function (p) { return { titel: p.titel, text: p.text && p.text.indexOf('Was genau drin ist') >= 0 ? 'Laut Angebot ' + (dok.nummer || '') + '.' : p.text, betrag: H.betragText(H.cent(p.betrag)) }; });
        s.nachlaesse.forEach(function (n) { neu.positionen.push({ titel: n.titel || 'Nachlass', text: '', betrag: H.betragText(-n.cent) }); });
        neu.abzuege = anz ? [{ titel: 'Anzahlung erhalten', text: 'Rechnung ' + anz.nummer + ' vom ' + H.datum(anz.datum), betrag: H.betragText(KF.rechnungSummen(anz).zahlen) }] : [];
      } else {
        // Die Monatsrechnung kommt im Voraus: Ab Mitte des Monats ist der nächste Monat gemeint
        var tag = parseInt(heute.slice(8), 10) > 15 ? H.plusMonate(H.monatsAnfang(heute), 1) : heute;
        var voll = s.monatlich.map(function (p) { return { titel: p.titel, betrag: H.betragText(H.cent(p.betrag)) }; });
        var st = dok.einstieg && dok.einstieg.aktiv ? dok.einstieg : null;
        if (st && s.monatlich.length) {
          // Einstieg aus dem Angebot: erst Gratis-Monate, dann eine Zeit lang der Einstiegspreis für die Betreuung. Andere Monatsposten laufen voll mit.
          var gratis = parseInt(st.gratisMonate, 10) || 0, monate = parseInt(st.monate, 10) || 0;
          var lauf = { gratisRest: 0, nr: 1, von: monate, voll: voll, preis: H.betragText(H.cent(st.preis)), posten: s.einstiegNr };
          if (gratis && s.monatRest > 0) {
            // Im Gratis-Monat laufen die übrigen Monatsposten trotzdem: erste Rechnung mit 0 € für die Betreuung
            lauf.gratisRest = gratis - 1;
            lauf.nr = 0;
            monatsRechnung(neu, einstiegPosten(lauf, 'gratis'), tag);
            neu.merke = 'Gratis-Monat aus dem Angebot: „' + voll[s.einstiegNr].titel + '“ steht mit 0,00 € drin, die übrigen Posten laufen normal. Danach ' + monate + ' Monate zum Einstiegspreis.';
          } else {
            monatsRechnung(neu, einstiegPosten(lauf, 'einstieg'), tag);
            neu.merke = 'Einstiegspreis aus dem Angebot eingesetzt (' + H.euroAusCent(H.cent(st.preis)) + ' statt ' + H.euroAusCent(s.einstiegBasis) + '). ' +
              (gratis ? (gratis === 1 ? 'Der Gratis-Monat bekommt keine Rechnung: Diese hier ist für den ersten bezahlten Monat, prüf den Monat. ' : 'Die ' + gratis + ' Gratis-Monate bekommen keine Rechnung: Diese hier ist für den ersten bezahlten Monat, prüf den Monat. ') : '') +
              'Nach ' + monate + ' Monaten gilt der volle Preis.';
          }
          neu.einstiegLauf = lauf;
        } else {
          monatsRechnung(neu, voll, tag);
        }
        if (tag !== heute) neu.merke = (neu.merke ? neu.merke + ' ' : '') + 'Die Rechnung ist für ' + H.monatName(tag) + ' (im Voraus). Soll sie für ' + H.monatName(heute) + ' sein, ändere Betreff, Zeitraum und Positionen.';
      }
      return neu;
    }
    if (ziel === 'rechnung-monat-naechster') {
      neu = uebernimmKunde(D.neu('rechnung', einst));
      neu.angebotNr = dok.angebotNr || '';
      var naechster = H.plusMonate(H.monatsAnfang(dok.zeitraumVon || dok.datum), 1);
      var posten = (dok.positionen || []).map(function (p) { return { titel: (p.titel || '').replace(/ (Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) \d{4}$/, ''), betrag: p.betrag }; });
      // Einstiegspreis mitzählen: Nach der vereinbarten Zahl von Monaten gilt von selbst der volle Preis
      var lauf = dok.einstiegLauf;
      if (lauf && lauf.von > 0 && lauf.voll) {
        var weiter = { gratisRest: lauf.gratisRest || 0, nr: lauf.nr, von: lauf.von, voll: lauf.voll, preis: lauf.preis, posten: lauf.posten };
        if (weiter.gratisRest > 0) {
          weiter.gratisRest--;
          posten = einstiegPosten(weiter, 'gratis');
          neu.einstiegLauf = weiter;
          neu.merke = 'Noch ein Gratis-Monat: „' + lauf.voll[lauf.posten].titel + '“ steht mit 0,00 € drin.';
        } else if (lauf.nr >= lauf.von) {
          posten = kopie(lauf.voll);
          neu.merke = 'Der Einstiegspreis ist nach ' + lauf.von + ' Monaten vorbei. Ab dieser Rechnung gilt der volle Preis.';
        } else {
          weiter.nr++;
          posten = einstiegPosten(weiter, 'einstieg');
          neu.einstiegLauf = weiter;
          neu.merke = 'Einstiegspreis, Monat ' + weiter.nr + ' von ' + lauf.von + '.';
        }
      }
      monatsRechnung(neu, posten, naechster);
      return neu;
    }
    if (ziel === 'erinnerung') {
      neu = uebernimmKunde(D.neu('erinnerung', einst));
      neu.rechnungNr = dok.nummer || '';
      neu.rechnungDatum = dok.datum || '';
      neu.betrag = H.betragText(KF.rechnungSummen(dok).zahlen);
      neu.faelligAm = dok.zahlbarBis || '';
      neu.neueFrist = H.plusTage(heute, f.erinnerungTage);
      erinnerungTexte(neu);
      return neu;
    }
    if (ziel === 'uebergabe') {
      neu = uebernimmKunde(D.neu('uebergabe', einst));
      neu.angebotNr = dok.nummer || '';
      neu.loesung = (dok.betreff || '').replace(/ für .*$/, '');
      neu.hatMonat = KF.angebotSummen(dok).monatlich.length > 0;
      neu.funktionen = [];
      (dok.gruppen || []).forEach(function (g) {
        if ((g.titel || '').indexOf(T_BETREUUNG) === 0) return;
        H.liste(g.punkte).forEach(function (p) {
          // Die Einweisung hat im Protokoll ihre eigene Zeile, und die Meta-Gebühren sind keine Funktion zum Abhaken
          if (/^Einweisung/.test(p)) return;
          var text = p.replace(/\s*Die Gebühren von Meta[^.]*\./, '').trim();
          if (text) neu.funktionen.push({ text: text, ok: true });
        });
      });
      return neu;
    }
    if (ziel === 'referenz') {
      neu = uebernimmKunde(D.neu('referenz', einst));
      neu.angebotNr = dok.nummer || '';
      referenzAusAngebot(neu, dok);
      return neu;
    }
    return null;
  };

  /* Die Vereinbarung nennt nur, was im Angebot wirklich steht: Bei einer Web-App mit Nachlass für erste
     Projekte darf nicht der Gratis-Monat des Anfrage-Assistenten versprochen werden. */
  function referenzAusAngebot(neu, angebot) {
    var s = KF.angebotSummen(angebot);
    var mitAnfrage = hatAnfrage(angebot);
    var anfrageReferenz = typeof angebot.referenzAnfrage === 'boolean' ? angebot.referenzAnfrage : (mitAnfrage && !!(angebot.einstieg && angebot.einstieg.aktiv));
    var ersteProjekte = s.nachlaesse.some(function (n) { return n.titel === T_ERSTE; });
    neu.einleitung = anfrageReferenz ? TEXTE.referenzEinleitung.anfrage : (ersteProjekte ? TEXTE.referenzEinleitung.projekt : TEXTE.referenzEinleitung.neutral);
    var zeilen = [];
    var einrichtung = (angebot.preisWort || 'Festpreis') === 'Einrichtung';
    var stufe = s.nachlaesse.filter(function (n) { return n.titel !== T_ERSTE; })[0];
    var erste = s.nachlaesse.filter(function (n) { return n.titel === T_ERSTE; })[0];
    var projekte = projektPosten(angebot);
    if (anfrageReferenz && stufe) {
      // Der Nachlass des Referenzbetriebs gilt der Einrichtung des Anfrage-Assistenten
      var einr = (angebot.einmalig || []).filter(function (p) { return p.titel === T_EINRICHTUNG; })[0];
      var vollEinr = einr ? H.cent(einr.betrag) : s.voll;
      var festEinr = Math.max(0, vollEinr - stufe.cent);
      zeilen.push(festEinr === 0 ? 'Die Einrichtung kostet dich nichts (statt ' + H.euroAusCent(vollEinr) + ').' : 'Die Einrichtung kostet dich ' + H.euroAusCent(festEinr) + ' statt ' + H.euroAusCent(vollEinr) + '.');
    }
    if (erste) {
      // Der Nachlass für erste Projekte gilt nur dem Projekt. Ein Einführungspreis des Anfrage-Assistenten hängt an keiner Gegenleistung und steht hier nicht.
      var vollProjekt = projekte.reduce(function (sum, p) { return sum + H.cent(p.betrag); }, 0);
      var name = projekte.length === 1 && projekte[0].titel ? '„' + projekte[0].titel + '“' : 'dein Projekt';
      zeilen.push('Für ' + name + ' zahlst du ' + H.euroAusCent(Math.max(0, vollProjekt - erste.cent)) + ' statt ' + H.euroAusCent(vollProjekt) + '.');
    }
    if (!anfrageReferenz && !erste && s.nachlass > 0) {
      // Von Hand als Referenz markiert: der Nachlass des Angebots
      if (s.fest === 0) zeilen.push((einrichtung ? 'Die Einrichtung kostet dich nichts' : 'Der Festpreis entfällt für dich') + ' (statt ' + H.euroAusCent(s.voll) + ').');
      else zeilen.push('Du zahlst ' + (einrichtung ? 'für die Einrichtung ' : 'als Festpreis ') + H.euroAusCent(s.fest) + ' statt ' + H.euroAusCent(s.voll) + '.');
    }
    var st = angebot.einstieg && angebot.einstieg.aktiv && s.monatlich.length ? angebot.einstieg : null;
    if (st) {
      var gratis = parseInt(st.gratisMonate, 10) || 0, monate = parseInt(st.monate, 10) || 0;
      var wofuer = s.monatlich.length > 1 ? ' für „' + s.monatlich[s.einstiegNr].titel + '“' : '';
      if (gratis) zeilen.push((gratis === 1 ? 'Der erste Monat ist' : 'Die ersten ' + gratis + ' Monate sind') + wofuer + ' gratis.');
      zeilen.push((gratis ? 'Danach zahlst du ' : 'Du zahlst ') + monate + ' Monate lang' + (gratis ? '' : wofuer) + ' je ' + H.euro(st.preis) + ' statt ' + H.euroAusCent(s.einstiegBasis) + ' im Monat.');
    }
    if (anfrageReferenz) zeilen.push('Die WhatsApp-Erweiterung gibt’s ohne Aufpreis, wenn du sie nutzt.');
    neu.bekommst = zeilen.join('\n');
    neu.gibst = TEXTE.referenzGibst.map(function (z, i) { return i === 1 && !mitAnfrage ? TEXTE.referenzZahlenOhneAnfragen : z; }).join('\n');
  }

  // Monatsposten während des Einstiegs: Die Betreuung kostet 0 € (Gratis-Monat) oder den Einstiegspreis, alles andere voll
  function einstiegPosten(lauf, stand) {
    return lauf.voll.map(function (p, i) {
      if (i !== lauf.posten) return { titel: p.titel, betrag: p.betrag };
      return stand === 'gratis' ? { titel: p.titel, betrag: '0,00', zusatz: 'Gratis-Monat laut Angebot.' } : { titel: p.titel, betrag: lauf.preis };
    });
  }

  // Monatsrechnung für den Monat, in dem "tag" liegt
  function monatsRechnung(neu, posten, tag) {
    var von = H.monatsAnfang(tag), bis = H.monatsEnde(tag);
    neu.art = 'monat';
    neu.zeitraumVon = von;
    neu.betreff = 'Betreuung ' + H.monatName(von);
    neu.einleitung = 'hier ist die Rechnung für ' + H.monatName(von) + '.';
    neu.leistung = H.datum(von).slice(0, 6) + '–' + H.datum(bis);
    neu.positionen = posten.length ? posten.map(function (p) { return { titel: p.titel + ' ' + H.monatName(von), text: (p.zusatz ? p.zusatz + ' ' : '') + 'Zeitraum ' + H.datum(von) + ' bis ' + H.datum(bis) + '.', betrag: p.betrag }; }) : [{ titel: 'Betreuung ' + H.monatName(von), text: 'Zeitraum ' + H.datum(von) + ' bis ' + H.datum(bis) + '.', betrag: '' }];
    neu.gruss = 'Danke dir.';
  }
  D.monatsRechnung = monatsRechnung;
})();
