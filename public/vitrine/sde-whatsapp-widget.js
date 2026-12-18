/* Widget WhatsApp du site public SDE.
 * Bouton flottant qui ouvre une petite fenêtre : choix d'un sujet, message facultatif,
 * puis ouverture de WhatsApp (discussion directe avec le secrétariat).
 * Aucune donnée n'est envoyée au serveur du site : le message passe uniquement par WhatsApp. */
(() => {
 "use strict";
 if (window.__sdeWhatsappWidget) return;
 window.__sdeWhatsappWidget = true;

 const NUMERO = "2250778689573"; /* Secrétariat SDE — WhatsApp Business */
 const CHAINE = "https://whatsapp.com/channel/0029Vb7BYdL3WHTVwJ0bwC0G";
 const GROUPE = "https://chat.whatsapp.com/EoI9QvyDSqHGTfJzpa1rJT";
 const SUJETS = [
  "Rejoindre le mouvement",
  "Question sur un programme ou un événement",
  "Demande de prière",
  "Soutenir la vision",
  "Autre demande"
 ];

 const css = `
 .sde-wa,.sde-wa *{box-sizing:border-box}
 .sde-wa{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9990;font-family:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c1b22}
 .sde-wa__btn{display:flex;align-items:center;gap:.5rem;height:56px;min-width:56px;padding:0 16px;border:0;border-radius:28px;background:#25D366;color:#fff;font:700 .95rem/1 inherit;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35),0 0 0 2px rgba(212,175,55,.85);transition:transform .15s ease,box-shadow .15s ease}
 .sde-wa__btn:hover{transform:translateY(-2px)}
 .sde-wa__btn:focus-visible,.sde-wa a:focus-visible,.sde-wa select:focus-visible,.sde-wa textarea:focus-visible,.sde-wa__close:focus-visible{outline:3px solid #D4AF37;outline-offset:2px}
 .sde-wa__btn svg{width:28px;height:28px;flex:none;fill:currentColor}
 .sde-wa__panel{position:absolute;right:0;bottom:68px;width:min(340px,calc(100vw - 32px));max-height:calc(100vh - 110px);overflow:auto;background:#fff;border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.4);border:1px solid rgba(107,79,160,.25)}
 .sde-wa__panel[hidden]{display:none}
 .sde-wa__head{display:flex;gap:.6rem;align-items:center;padding:14px 16px;background:linear-gradient(135deg,#4a3470,#6B4FA0);color:#fff;border-radius:16px 16px 0 0}
 .sde-wa__head b{display:block;font-size:1rem}
 .sde-wa__head small{display:block;opacity:.85;font-size:.78rem;margin-top:2px}
 .sde-wa__close{margin-left:auto;background:transparent;border:0;color:#fff;font-size:1.5rem;line-height:1;cursor:pointer;padding:4px 8px;border-radius:8px}
 .sde-wa__body{padding:14px 16px 16px;display:grid;gap:10px}
 .sde-wa__body p{margin:0;font-size:.9rem;line-height:1.45}
 .sde-wa label{font-size:.78rem;font-weight:700;color:#4a3470}
 .sde-wa select,.sde-wa textarea{width:100%;margin-top:4px;padding:10px;border:1px solid #cfc7dd;border-radius:10px;font:inherit;font-size:.92rem;color:#1c1b22;background:#fff}
 .sde-wa textarea{min-height:76px;resize:vertical}
 .sde-wa__go{display:flex;align-items:center;justify-content:center;gap:.5rem;padding:12px;border-radius:12px;background:#25D366;color:#073b1a;font-weight:800;text-decoration:none;font-size:.95rem}
 .sde-wa__go svg{width:20px;height:20px;fill:currentColor}
 .sde-wa__more{display:flex;gap:12px;flex-wrap:wrap;font-size:.82rem}
 .sde-wa__more a{color:#4a3470;font-weight:700}
 .sde-wa__note{font-size:.72rem!important;color:#5d5870;opacity:.9}
 @media (max-width:520px){.sde-wa__btn span{display:none}.sde-wa__btn{padding:0;width:56px;justify-content:center}}
 @media print{.sde-wa{display:none}}
 @media (prefers-reduced-motion:reduce){.sde-wa__btn{transition:none}}
 `;

 const ICONE = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16.04 3C9.4 3 4 8.4 4 15.02c0 2.12.56 4.19 1.62 6.02L4 29l8.14-1.6a12.03 12.03 0 0 0 3.9.65h.01C22.68 28.05 28 22.65 28 16.03 28 9.4 22.68 3 16.04 3Zm0 22.03h-.01c-1.2 0-2.37-.32-3.4-.93l-.24-.15-4.83.95.99-4.7-.16-.25a9.96 9.96 0 0 1-1.54-5.3c0-5.5 4.49-9.98 10.02-9.98 5.52 0 10.01 4.48 10.01 9.99 0 5.5-4.49 9.37-10.84 10.37ZM21.5 18.2c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.67-2.08-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/></svg>';

 const construire = () => {
  const style = document.createElement("style");
  style.id = "sde-wa-style";
  style.textContent = css;
  document.head.append(style);

  const racine = document.createElement("div");
  racine.className = "sde-wa";
  racine.setAttribute("data-sde-whatsapp", "");
  racine.innerHTML =
   '<div class="sde-wa__panel" id="sde-wa-panel" role="dialog" aria-labelledby="sde-wa-titre" hidden>' +
    '<div class="sde-wa__head"><div><b id="sde-wa-titre">Secrétariat S.D.E.</b><small>Répond généralement dans la journée</small></div>' +
    '<button type="button" class="sde-wa__close" aria-label="Fermer la fenêtre WhatsApp">×</button></div>' +
    '<div class="sde-wa__body">' +
     "<p>Paix à vous ! Écrivez-nous directement sur WhatsApp, nous vous répondrons avec joie.</p>" +
     '<div><label for="sde-wa-sujet">Votre demande</label><select id="sde-wa-sujet">' +
      SUJETS.map((s) => "<option>" + s + "</option>").join("") + "</select></div>" +
     '<div><label for="sde-wa-msg">Votre message (facultatif)</label><textarea id="sde-wa-msg" maxlength="500" placeholder="Votre nom, votre ville, votre question…"></textarea></div>' +
     '<a class="sde-wa__go" href="#" target="_blank" rel="noopener noreferrer" aria-label="Écrire au secrétariat sur WhatsApp (nouvel onglet)">' + ICONE + "Écrire sur WhatsApp</a>" +
     '<div class="sde-wa__more"><a href="' + CHAINE + '" target="_blank" rel="noopener noreferrer">Suivre la Chaîne</a>' +
      '<a href="' + GROUPE + '" target="_blank" rel="noopener noreferrer">Rejoindre le groupe</a></div>' +
     '<p class="sde-wa__note">Votre message est envoyé via WhatsApp, pas par ce site.</p>' +
    "</div></div>" +
   '<button type="button" class="sde-wa__btn" aria-expanded="false" aria-controls="sde-wa-panel" aria-label="Discuter avec le secrétariat sur WhatsApp">' +
    ICONE + "<span>Écrire sur WhatsApp</span></button>";
  document.body.append(racine);

  const bouton = racine.querySelector(".sde-wa__btn");
  const panneau = racine.querySelector(".sde-wa__panel");
  const fermer = racine.querySelector(".sde-wa__close");
  const sujet = racine.querySelector("#sde-wa-sujet");
  const msg = racine.querySelector("#sde-wa-msg");
  const aller = racine.querySelector(".sde-wa__go");

  const lien = () => {
   const texte = "Paix à vous, je vous écris depuis le site mouvement-sde.org.\nSujet : " + sujet.value +
    (msg.value.trim() ? "\n" + msg.value.trim() : "");
   return "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(texte);
  };
  const majLien = () => { aller.href = lien(); };
  const ouvrir = (o) => {
   panneau.hidden = !o;
   bouton.setAttribute("aria-expanded", String(o));
   if (o) { majLien(); sujet.focus(); } else bouton.focus();
  };
  bouton.addEventListener("click", () => ouvrir(panneau.hidden));
  fermer.addEventListener("click", () => ouvrir(false));
  sujet.addEventListener("change", majLien);
  msg.addEventListener("input", majLien);
  aller.addEventListener("click", majLien);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panneau.hidden) ouvrir(false); });
  document.addEventListener("click", (e) => { if (!panneau.hidden && !racine.contains(e.target)) ouvrir(false); });
  majLien();
 };

 if (document.body) construire();
 else document.addEventListener("DOMContentLoaded", construire, { once: true });
})();
