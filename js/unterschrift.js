/* Kniff Formulare – Unterschrift mit dem Finger
   Ein Fenster mit weißem Feld. Gespeichert werden nur die Striche (Punkte in einem
   Feld von 300 × 100), kein Bild. So landet die Unterschrift gestochen scharf im PDF. */
(function () {
  'use strict';
  var KF = (window.KF = window.KF || {});

  KF.unterschriftSvg = function (u) {
    if (!u || !u.striche || !u.striche.length) return '';
    var d = u.striche.map(function (strich) {
      var teile = strich.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; });
      if (strich.length === 1) teile.push('L' + (strich[0][0] + 0.1) + ' ' + strich[0][1]);
      return teile.join(' ');
    }).join(' ');
    return '<svg viewBox="0 0 300 100" aria-label="Unterschrift"><path fill="none" stroke="#0B0B0C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="' + d + '"/></svg>';
  };

  /* Öffnet das Fenster. fertig(u) bekommt {striche: [...]} oder wird bei Abbruch nicht gerufen. */
  KF.unterschreiben = function (titel, fertig) {
    var dialog = document.createElement('dialog');
    dialog.className = 'breit';
    dialog.innerHTML = '<div class="dialog-innen"><h2></h2><canvas class="pad" width="900" height="300"></canvas>' +
      '<div class="pad-linie">Mit dem Finger oder der Maus im weißen Feld unterschreiben.</div>' +
      '<div class="schluss"><button type="button" class="knopf still" data-a="leeren">Leeren</button>' +
      '<button type="button" class="knopf" data-a="zu">Abbrechen</button>' +
      '<button type="button" class="knopf haupt" data-a="ok">Übernehmen</button></div></div>';
    dialog.querySelector('h2').textContent = titel;
    document.body.appendChild(dialog);
    var pad = dialog.querySelector('canvas');
    var stift = pad.getContext('2d');
    var striche = [];
    var aktuell = null;

    function malen() {
      stift.clearRect(0, 0, pad.width, pad.height);
      stift.lineWidth = 6; stift.lineCap = 'round'; stift.lineJoin = 'round'; stift.strokeStyle = '#0B0B0C';
      striche.forEach(function (s) {
        stift.beginPath();
        s.forEach(function (p, i) { if (i) stift.lineTo(p[0] * 3, p[1] * 3); else stift.moveTo(p[0] * 3, p[1] * 3); });
        if (s.length === 1) stift.lineTo(s[0][0] * 3 + 0.3, s[0][1] * 3);
        stift.stroke();
      });
    }
    function punkt(ev) {
      var r = pad.getBoundingClientRect();
      var x = ((ev.clientX - r.left) / r.width) * 300;
      var y = ((ev.clientY - r.top) / r.height) * 100;
      return [Math.round(Math.max(0, Math.min(300, x)) * 10) / 10, Math.round(Math.max(0, Math.min(100, y)) * 10) / 10];
    }
    pad.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      pad.setPointerCapture(ev.pointerId);
      aktuell = [punkt(ev)];
      striche.push(aktuell);
      malen();
    });
    pad.addEventListener('pointermove', function (ev) {
      if (!aktuell) return;
      ev.preventDefault();
      var p = punkt(ev);
      var l = aktuell[aktuell.length - 1];
      if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) < 0.8) return;
      aktuell.push(p);
      malen();
    });
    function ende() { aktuell = null; }
    pad.addEventListener('pointerup', ende);
    pad.addEventListener('pointercancel', ende);

    function schliessen() { dialog.close(); dialog.remove(); }
    dialog.addEventListener('cancel', function (ev) { ev.preventDefault(); schliessen(); });
    dialog.addEventListener('click', function (ev) {
      var a = ev.target.getAttribute && ev.target.getAttribute('data-a');
      if (a === 'leeren') { striche = []; malen(); }
      else if (a === 'zu') schliessen();
      else if (a === 'ok') {
        var u = striche.length ? { striche: striche } : null;
        schliessen();
        fertig(u);
      }
    });
    dialog.showModal();
  };
})();
