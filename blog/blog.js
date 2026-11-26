(function(){
  var root=document.documentElement,b=document.getElementById("tema"),m=window.matchMedia("(prefers-color-scheme: dark)");
  function escuro(){return root.dataset.theme?root.dataset.theme==="dark":m.matches}
  function rotulo(){b.setAttribute("aria-label",escuro()?"Mudar para o tema claro":"Mudar para o tema escuro")}
  b.addEventListener("click",function(){root.dataset.theme=escuro()?"light":"dark";rotulo()});
  m.addEventListener("change",rotulo);rotulo();
})();
