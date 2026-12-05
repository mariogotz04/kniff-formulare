/* Kniff Formulare – Start: Auftrag aus der Adresse ausführen oder die Oberfläche zeigen */
(function () {
  'use strict';
  var KF = window.KF;
  if (KF.auftragStarten()) return;
  if (KF.app && KF.app.start) KF.app.start();
})();
