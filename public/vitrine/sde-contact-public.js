/* Contact administrable : texte, href et numéro cohérents, repli statique sans écriture. */
(()=>{
function actualiserContact51(){
   if(typeof fetch!=="function") return;
   fetch("/api/site").then(r=>r.ok?r.json():null).then(site=>{
    const c=site?.contact||{};
    const mail=String(c.email||"").trim(),tel=String(c.telephone||"").trim();
    if(/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(mail))
      document.querySelectorAll('a[href^="mailto:infosoldat@gmail.com"],#c-mail').forEach(a=>{
        const href=a.getAttribute("href")||"";
        const suffix=href.includes("?")?href.slice(href.indexOf("?")):"";
        if(a.id==="c-mail"||a.textContent.trim()==="infosoldat@gmail.com")a.textContent=mail;
        a.setAttribute("href","mailto:"+mail+suffix);
      });
    if(/^[+\d][\d\s().-]{5,}$/.test(tel)){
      const num=tel.replace(/[\s().-]/g,"").replace(/^00/,"+");
      document.querySelectorAll('footer a[href="tel:+2250778689573"],#c-tel').forEach(a=>{a.textContent=tel;a.setAttribute("href","tel:"+num);});
    }
   }).catch(()=>{});
 }

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",actualiserContact51,{once:true});else actualiserContact51();
})();
