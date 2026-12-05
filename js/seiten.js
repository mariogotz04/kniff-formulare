/* Kniff Formulare – Seiten setzen
   Nimmt die Beschreibung eines Dokuments (Kopf, Anschrift, Blöcke, Fuß) und verteilt
   die Blöcke auf A4-Seiten. Passt ein Block nicht mehr, kommt er auf die nächste Seite. */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});
  var e = KF.hilfe.e;

  function element(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function neueSeite(ziel, b, erste) {
    var blatt = document.createElement('section');
    blatt.className = 'blatt' + (b.fussKurz ? ' b-fuss-kurz' : '');
    var html = '<header class="b-kopf">' + KF.logoSvg('#0B0B0C') + '<span class="b-claim">' + e(erste ? b.claim : b.folgeClaim || b.claim) + '</span></header>';
    var klasse = 'b-folge';
    if (erste) {
      if (b.anschrift) {
        klasse = 'b-mit-anschrift';
        html += '<div class="b-anschrift"><div class="b-absender">' + e(b.anschrift.absender) + '</div><div class="b-empfaenger">' +
          b.anschrift.zeilen.map(function (z, i) { return i === 0 ? '<span class="fett">' + e(z) + '</span>' : e(z); }).join('<br>') + '</div></div>';
        html += '<div class="b-angaben">' + (b.angaben || []).map(function (a) {
          return '<div class="b-angabe"><span class="l">' + e(a[0]) + '</span><span class="w">' + e(a[1]) + '</span></div>';
        }).join('') + '</div>';
      } else {
        klasse = 'b-ohne-anschrift';
      }
    }
    html += '<main class="b-inhalt ' + klasse + '"></main>';
    html += '<div class="b-seitenzahl"></div>';
    html += '<footer class="b-fuss">' + b.fuss.map(function (spalte) { return '<div>' + spalte + '</div>'; }).join('') + '</footer>';
    blatt.innerHTML = html;
    ziel.appendChild(blatt);
    return { blatt: blatt, inhalt: blatt.querySelector('.b-inhalt') };
  }

  function zuVoll(inhalt) {
    return inhalt.scrollHeight > inhalt.clientHeight + 1;
  }

  /* ziel: leeres Element, das die Seiten aufnimmt. Gibt die Liste der .blatt-Elemente zurück. */
  KF.hinweisZuLang = 'Ein Abschnitt ist länger als eine Seite und läuft unten über den Rand. Teil ihn in mehrere Absätze oder Punkte auf.';
  KF.seitenBauen = function (ziel, b) {
    ziel.innerHTML = '';
    var seite = neueSeite(ziel, b, true);
    var blaetter = [seite.blatt];
    b.bloecke.forEach(function (html) {
      if (!html) return;
      var block = element(html);
      if (!block) return;
      seite.inhalt.appendChild(block);
      if (zuVoll(seite.inhalt) && block.hasAttribute('data-wenn-platz')) {
        // Schmuck wie „Pack ma’s.“ fällt weg, statt allein auf einer neuen Seite zu stehen
        seite.inhalt.removeChild(block);
        return;
      }
      if (zuVoll(seite.inhalt) && seite.inhalt.children.length > 1) {
        // Block (und Überschriften direkt davor, die bei ihm bleiben sollen) auf die nächste Seite
        var mit = [block];
        var davor = block.previousElementSibling;
        while (davor && davor.hasAttribute('data-halten') && davor.previousElementSibling) {
          mit.unshift(davor);
          davor = davor.previousElementSibling;
        }
        seite = neueSeite(ziel, b, false);
        blaetter.push(seite.blatt);
        mit.forEach(function (m) { seite.inhalt.appendChild(m); });
      }
    });
    // Ein einzelner Block, der höher ist als eine Seite, lässt sich nicht umbrechen: Das wird gemeldet
    blaetter.abgeschnitten = blaetter.some(function (blatt) { return zuVoll(blatt.querySelector('.b-inhalt')); });
    if (blaetter.length > 1) {
      blaetter.forEach(function (blatt, i) {
        blatt.querySelector('.b-seitenzahl').textContent = 'Seite ' + (i + 1) + ' von ' + blaetter.length;
      });
    }
    return blaetter;
  };
})();
