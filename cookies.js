/* Aviso de cookies e etiquetas de medição da Singullar Group.
   Nada é carregado antes de a pessoa aceitar. As etiquetas de anúncio só entram com ID preenchido abaixo e depois do aceite. */
(function () {
  "use strict";

  // IDs das contas. Vazio = aquela rede fica desligada.
  var IDS = {
    googleAds: "",  // etiqueta do Google Ads, no formato AW-0000000000 (remarketing e conversões)
    ga4: "",        // Google Analytics 4, no formato G-XXXXXXXXXX (opcional)
    metaPixel: ""   // ID numérico do pixel da Meta (Facebook e Instagram)
  };

  // O script do Traqueamento (medição própria) está nas páginas e lê a escolha gravada na chave abaixo.
  var TRAQUEAMENTO = true;

  var CHAVE = "cookie-consent";
  var previa = /[?&]cookies=previa\b/.test(location.search); // só mostra o aviso, para conferir o visual
  if (!IDS.googleAds && !IDS.ga4 && !IDS.metaPixel && !TRAQUEAMENTO && !previa) return;

  function ler() {
    try { return JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (e) { return null; }
  }
  function gravar(aceitou) {
    try { localStorage.setItem(CHAVE, JSON.stringify({ marketing: aceitou, data: new Date().toISOString().slice(0, 10) })); } catch (e) {}
  }

  var ligado = false;
  function ligar() {
    if (ligado) return;
    ligado = true;
    var gid = IDS.googleAds || IDS.ga4;
    if (gid) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("consent", "default", { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" });
      window.gtag("js", new Date());
      if (IDS.googleAds) window.gtag("config", IDS.googleAds);
      if (IDS.ga4) window.gtag("config", IDS.ga4);
      var g = document.createElement("script");
      g.async = true;
      g.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gid);
      document.head.appendChild(g);
    }
    if (IDS.metaPixel) {
      var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      if (!window._fbq) window._fbq = f;
      f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
      var m = document.createElement("script");
      m.async = true;
      m.src = "https://connect.facebook.net/pt_BR/fbevents.js";
      document.head.appendChild(m);
      window.fbq("init", IDS.metaPixel);
      window.fbq("track", "PageView");
    }
    // Cliques que interessam: ir para o pagamento e chamar no WhatsApp.
    document.addEventListener("click", function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
      if (!a) return;
      var h = a.href || "";
      if (h.indexOf("pay.kiwify.com.br") > -1) {
        if (window.gtag) window.gtag("event", "begin_checkout");
        if (window.fbq) window.fbq("track", "InitiateCheckout");
      } else if (h.indexOf("wa.me/") > -1 || h.indexOf("api.whatsapp.com") > -1) {
        if (window.gtag) window.gtag("event", "generate_lead");
        if (window.fbq) window.fbq("track", "Contact");
      }
    }, true);
  }

  var caixa = null;
  function fechar() { if (caixa) { caixa.remove(); caixa = null; } }
  function decidir(aceitou) {
    gravar(aceitou);
    fechar();
    if (aceitou && !previa) ligar();
  }
  function abrir() {
    if (caixa) return;
    var css = document.createElement("style");
    css.textContent =
      ".ck{position:fixed;left:16px;right:16px;bottom:16px;z-index:90;max-width:560px;margin:0 auto;padding:18px 20px;border-radius:18px;" +
      "background:var(--card,#fff);color:var(--tx,#16171a);border:1px solid var(--line,#e1dfd8);box-shadow:0 18px 40px -18px rgba(0,0,0,.45);" +
      "font:400 15px/1.5 inherit}" +
      ".ck p{margin:0 0 14px}.ck a{color:inherit;text-decoration:underline}" +
      ".ck div{display:flex;gap:10px;flex-wrap:wrap}" +
      ".ck button{flex:1 1 140px;min-height:44px;padding:10px 16px;border-radius:12px;font:650 15px/1 inherit;cursor:pointer;" +
      "border:1px solid var(--line,#e1dfd8);background:transparent;color:inherit}" +
      ".ck button[data-ck=sim]{background:var(--acc,#4b3df2);border-color:var(--acc,#4b3df2);color:var(--acc-tx,#fff)}" +
      ".ck button:focus-visible{outline:2px solid var(--acc,#4b3df2);outline-offset:2px}";
    document.head.appendChild(css);
    caixa = document.createElement("section");
    caixa.className = "ck";
    caixa.setAttribute("role", "dialog");
    caixa.setAttribute("aria-label", "Aviso de cookies");
    caixa.innerHTML =
      "<p>Usamos cookies para medir as visitas e mostrar os nossos anúncios a quem passou por aqui. Você escolhe. " +
      '<a href="/privacidade/">Como usamos os seus dados</a></p>' +
      '<div><button type="button" data-ck="nao">Recusar</button><button type="button" data-ck="sim">Aceitar</button></div>';
    caixa.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button[data-ck]") : null;
      if (b) decidir(b.getAttribute("data-ck") === "sim");
    });
    document.body.appendChild(caixa);
  }

  function iniciar() {
    // Qualquer link com data-cookies reabre o aviso, para a pessoa mudar a escolha.
    document.addEventListener("click", function (ev) {
      var l = ev.target && ev.target.closest ? ev.target.closest("[data-cookies]") : null;
      if (l) { ev.preventDefault(); abrir(); }
    });
    var escolha = previa ? null : ler();
    if (!escolha) abrir();
    else if (escolha.marketing) ligar();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
