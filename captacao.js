/* Captação de contato da Singullar Group: nome, e-mail e telefone digitados pela pessoa.
   - Valida os campos marcados com data-valida e deixa o navegador bloquear o envio enquanto houver erro
     (setCustomValidity). Assim o evento "submit" só acontece com os dados válidos, e o Traqueamento,
     que lê o formulário nesse evento, nunca recebe dado pela metade.
   - Guarda o contato só nesta aba (sessionStorage), para a /lp/ não pedir de novo. Nunca vai para a URL. */
(function () {
  "use strict";

  var CHAVE = "sg-contato";
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function digitos(v) { return String(v || "").replace(/\D/g, ""); }

  /* DDD + número (10 ou 11 dígitos), sem o 55 e sem o 0 de longa distância; null quando não dá para
     ter certeza. Nunca troca um número por outro: só tira o que é inequívoco. */
  function telefoneLocal(v) {
    var d = digitos(v);
    if (d.charAt(0) === "0") {
      if (d.length !== 11 && d.length !== 12) return null; // só "0 + DDD + número"; código de operadora, não
      d = d.slice(1);
    } else if ((d.length === 12 || d.length === 13) && d.indexOf("55") === 0) {
      d = d.slice(2);
    }
    return d.length === 10 || d.length === 11 ? d : null;
  }
  /* Motivo da recusa, ou "" quando o número é válido. */
  function problemaTelefone(v) {
    var d = telefoneLocal(v);
    if (!d) return "Coloque o DDD e o número, com 10 ou 11 dígitos. Exemplo: (11) 98765-4321";
    if (!/^[1-9][1-9]/.test(d)) return "Confira o DDD: dois dígitos, de 11 a 99. Exemplo: (11) 98765-4321";
    if (d.length === 11 && d.charAt(2) !== "9") return "Celular tem 9 dígitos depois do DDD e começa com 9. Exemplo: (11) 98765-4321";
    if (d.length === 10 && "2345".indexOf(d.charAt(2)) === -1) return "Telefone fixo tem 8 dígitos depois do DDD e começa com 2, 3, 4 ou 5. Exemplo: (11) 3456-7890";
    return "";
  }
  function telefoneValido(v) { return problemaTelefone(v) === ""; }
  function telefoneGuardado(v) { return telefoneValido(v) ? "55" + telefoneLocal(v) : ""; }
  function telefoneLegivel(v) {
    if (!telefoneValido(v)) return String(v || "");
    var d = telefoneLocal(v);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4);
  }
  function emailValido(v) { return EMAIL.test(String(v || "").trim()); }

  function ler() {
    try {
      var d = JSON.parse(window.sessionStorage.getItem(CHAVE) || "null");
      if (d && typeof d.nome === "string" && d.nome.trim() && emailValido(d.email) && telefoneValido(d.telefone)) return d;
    } catch (e) { /* armazenamento bloqueado ou valor estranho: segue sem */ }
    return null;
  }
  function guardar(d) {
    try { window.sessionStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) { /* aba privada: a /lp/ pede de novo */ }
  }
  function esquecer() {
    try { window.sessionStorage.removeItem(CHAVE); } catch (e) { /* nada a fazer */ }
  }

  /* O script do Traqueamento carrega com async: ele só lê o formulário se já estiver na página. */
  function rastreioPronto() { return !!(window.lt && window.lt.__v); }
  function esperarRastreio(ms, pronto) {
    if (rastreioPronto()) { pronto(true); return; }
    var limite = Date.now() + ms;
    var t = setInterval(function () {
      if (rastreioPronto()) { clearInterval(t); pronto(true); }
      else if (Date.now() > limite) { clearInterval(t); pronto(false); }
    }, 100);
  }
  /* Sem prazo e sem laço: chama pronto() quando o script do Traqueamento terminar de carregar
     (evento load da própria tag, ou o load da página). Se o script falhar, nunca chama. */
  function quandoRastreio(pronto) {
    if (rastreioPronto()) { pronto(); return; }
    var feito = false;
    function confere() { if (!feito && rastreioPronto()) { feito = true; pronto(); } }
    var tag = document.querySelector('script[src*="/api/publico/coleta/s.js"]');
    if (tag) tag.addEventListener("load", function () { setTimeout(confere, 0); });
    if (document.readyState !== "complete") window.addEventListener("load", confere);
  }

  /* Mensagem de erro de um campo, ou "" quando está certo. */
  function problema(el) {
    if (el.type === "checkbox") return el.checked ? "" : (el.getAttribute("data-msg-vazio") || "Marque para continuar.");
    var v = el.value.trim();
    if (!v) return el.getAttribute("data-msg-vazio") || "Preencha este campo.";
    var tipo = el.getAttribute("data-valida");
    /* typeMismatch: e-mails que o navegador recusa mesmo passando no regex (acento, ponto no fim, "_" no domínio). */
    if (tipo === "email" && (!emailValido(v) || (el.validity && el.validity.typeMismatch))) return "Confira o e-mail: sem acento nem espaço, e sem ponto no fim. Exemplo: nome@empresa.com.br";
    if (tipo === "telefone") return problemaTelefone(v);
    return "";
  }

  function caixaErro(el) { return document.getElementById(el.id + "-erro"); }

  function mostrar(el, msg) {
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    var caixa = caixaErro(el);
    if (!caixa) return;
    caixa.textContent = msg;
    caixa.hidden = !msg;
  }

  /* Liga a validação aos campos [data-valida] do formulário.
     aoBloquear(primeiroInvalido): chamado uma vez por tentativa de envio barrada. */
  function preparar(form, aoBloquear) {
    var vistos = {};
    function campos() { return Array.prototype.slice.call(form.querySelectorAll("[data-valida]")); }
    function sincronizar(el) {
      var msg = problema(el);
      el.setCustomValidity(msg);
      if (vistos[el.id]) mostrar(el, msg);
      return msg;
    }
    function sincronizarTodos() { campos().forEach(sincronizar); }

    form.addEventListener("input", function (e) { if (e.target.hasAttribute && e.target.hasAttribute("data-valida")) sincronizar(e.target); });
    form.addEventListener("change", function (e) { if (e.target.hasAttribute && e.target.hasAttribute("data-valida")) sincronizar(e.target); });
    form.addEventListener("focusout", function (e) {
      var el = e.target;
      if (!el.hasAttribute || !el.hasAttribute("data-valida") || el.type === "checkbox") return;
      if (el.getAttribute("data-valida") === "telefone" && telefoneValido(el.value)) el.value = telefoneLegivel(el.value);
      if (el.value.trim()) { vistos[el.id] = true; sincronizar(el); }
    });

    /* Envio barrado pelo navegador: sem balão nativo, mostra as mensagens e leva o foco ao primeiro erro. */
    var agendado = false;
    form.addEventListener("invalid", function (e) {
      e.preventDefault();
      if (e.target.hasAttribute && e.target.hasAttribute("data-valida")) { vistos[e.target.id] = true; sincronizar(e.target); }
      if (agendado) return;
      agendado = true;
      setTimeout(function () {
        agendado = false;
        var primeiro = form.querySelector(":invalid:not(fieldset):not(form)");
        if (aoBloquear) aoBloquear(primeiro);
        else if (primeiro) primeiro.focus();
      }, 0);
    }, true);

    /* Antes de qualquer outro ouvinte (o do Traqueamento fica no document): deixa o telefone legível
       com DDD, o formato que o coletor entende. */
    window.addEventListener("submit", function (e) {
      if (e.target !== form) return;
      campos().forEach(function (el) {
        if (el.getAttribute("data-valida") === "telefone" && telefoneValido(el.value)) el.value = telefoneLegivel(el.value);
      });
    }, true);

    sincronizarTodos();
    return {
      sincronizar: sincronizarTodos,
      limpar: function () { vistos = {}; campos().forEach(function (el) { mostrar(el, ""); }); sincronizarTodos(); }
    };
  }

  window.SGContato = {
    ler: ler,
    guardar: guardar,
    esquecer: esquecer,
    preparar: preparar,
    emailValido: emailValido,
    telefoneValido: telefoneValido,
    telefoneGuardado: telefoneGuardado,
    telefoneLegivel: telefoneLegivel,
    rastreioPronto: rastreioPronto,
    esperarRastreio: esperarRastreio,
    quandoRastreio: quandoRastreio
  };
})();
