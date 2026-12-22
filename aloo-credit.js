/* ============================================================
   SIGNATUUR — "Made with (aardappeltje)"
   ------------------------------------------------------------
   Zet automatisch mijn signatuur met het aardappeltje in een site.

   GEBRUIK (2 stappen):
   1. Kopieer dit bestand naar de map van je website.
   2. Zet in je HTML, op de plek waar de signatuur moet komen:
        <span data-aloo-credit></span>
      en onderaan, vlak voor </body>:
        <script src="aloo-credit.js" defer></script>

   Vergeet je stap 2a (de <span>)? Dan zet het script de signatuur
   gewoon onderaan in de <footer>.

   De tekstkleur past zich vanzelf aan de site aan (currentColor).
   ============================================================ */

(function () {

  // Het zelfgetekende aardappeltje (SVG)
  var ALOO =
    '<svg class="aloo" viewBox="0 0 28 20" aria-hidden="true"><g transform="rotate(-14 14 10)">' +
    '<path d="M3.2 10.6C2.6 6.4 6.3 3.3 10.4 3.7c1.6.1 2.6-.6 4.3-.7 4.6-.3 9.6 2.2 10.1 6.6.5 4.3-3 7.4-7.7 7.7-1.8.1-2.9.7-4.9.8-4.4.2-8.4-2.7-9-7.5Z" fill="#B88F5E"/>' +
    '<path d="M5.6 7.6c1.3-1.7 3.3-2.4 5.3-2.1" fill="none" stroke="#DCC29A" stroke-width="1.1" stroke-linecap="round"/>' +
    '<path d="M8.4 11.6l1.3.4M15.6 7.4l1.1.6M18.6 12.6l1.2-.3M12.6 14.2l.9.7" stroke="#7A5A36" stroke-width="1.1" stroke-linecap="round"/>' +
    '<circle cx="21.6" cy="8.6" r=".5" fill="#8C6A44"/><circle cx="6.8" cy="13.6" r=".45" fill="#8C6A44"/>' +
    '</g></svg>';

  // De link zelf
  var HTML =
    '<a class="aloo-credit" href="https://apsocials.nl" target="_blank" rel="noopener" ' +
    'aria-label="Made with aloo, website door AP Socials">' +
    'Made with ' + ALOO + '</a>';

  // De opmaak (wordt één keer in de pagina gezet)
  var CSS =
    '.aloo-credit{display:inline-flex;align-items:center;gap:5px;font-size:12px;' +
    'color:inherit;text-decoration:none;opacity:.45;transition:opacity .2s}' +
    '.aloo-credit:hover{opacity:1}' +
    '.aloo-credit .aloo{width:21px;height:15px;flex:none;transform-origin:50% 80%}' +
    '.aloo-credit:hover .aloo{animation:alooWiebel .7s ease-in-out}' +
    '@keyframes alooWiebel{0%,100%{transform:rotate(0)}25%{transform:rotate(-14deg)}' +
    '50%{transform:rotate(10deg)}75%{transform:rotate(-6deg)}}' +
    '@media (prefers-reduced-motion:reduce){.aloo-credit:hover .aloo{animation:none}}';

  function plaats() {
    // 1) Opmaak toevoegen (maar één keer)
    if (!document.getElementById('aloo-credit-stijl')) {
      var stijl = document.createElement('style');
      stijl.id = 'aloo-credit-stijl';
      stijl.textContent = CSS;
      document.head.appendChild(stijl);
    }

    // 2) Op alle plekken met data-aloo-credit de signatuur zetten
    var plekken = document.querySelectorAll('[data-aloo-credit]');

    // Geen plek aangegeven? Dan onderaan in de <footer>
    if (!plekken.length) {
      var footer = document.querySelector('footer');
      if (!footer) return;
      var span = document.createElement('span');
      footer.appendChild(span);
      plekken = [span];
    }

    for (var i = 0; i < plekken.length; i++) {
      plekken[i].innerHTML = HTML;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', plaats);
  } else {
    plaats();
  }
})();
