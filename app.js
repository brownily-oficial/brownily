/* Monta a página a partir do dados.js e controla o pedido. Não precisa editar. */
(function () {
  "use strict";
  var D = DADOS;
  var R = REGRAS;
  var FEE = D.entrega.taxa;
  var cart = {};
  // marca cada item com o desconto e a etiqueta da sua seção
  D.colecoes.forEach(function (c) {
    var d = R.descontoDe(c, D);
    c.grupos.forEach(function (g) { g.sabores.forEach(function (x) { x.__d = R.descontoDoItem(x, d); x.__fora = x.semDesconto && d ? R.textoDesconto(d) : ""; x.__tag = c.tag || ""; }); });
  });
  var PROMO = R.promocaoAtiva(D);   // promoção geral (ex.: Black Friday) valendo hoje
  function descCapa() {
    var c = D.colecoes.filter(function (k) { return k.id === D.capa.colecao; })[0];
    return c && c.ativa !== false ? R.descontoDe(c, D) : null;
  }
  // versão dos arquivos (vem do ?v= deste script): garante que o navegador pegue sempre a versão nova
  var V = (function () { var s = document.currentScript, m = s && /[?&]v=(\w+)/.exec(s.src); return m ? m[1] : ""; })();
  function ver(p) { return V ? p + "?v=" + V : p; }

  /* ---------- utilitários ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function brl(v) {
    var n = Number(v);
    var t = n % 1 === 0 ? String(n) : n.toFixed(2).replace(".", ",");
    return "R$ " + t;
  }
  function brlHtml(v) { return brl(v).replace(" ", "&nbsp;"); }
  function key(id, s) { return id + "|" + s; }
  function sizes() { return Object.keys(D.tamanhos); }
  // linhas de um item: P/M (tamanhos) ou as "linhas" próprias (sabores, unidade única...)
  function rowsOf(x) { return R.linhas(x, D.tamanhos, x.__d); }
  function isOut(sabor, k) { return (sabor.esgotado || []).indexOf(k) !== -1; }
  function allOut(sabor) {
    var r = rowsOf(sabor).filter(function (l) { return !l.head; });
    return r.length > 0 && r.every(function (l) { return isOut(sabor, l.key); });
  }
  function mini(foto) { return foto.replace(/^fotos\//, "fotos/mini/").replace(/\.\w+$/, ".jpg"); }

  // seções (colecoes) ativas que têm pelo menos um sabor
  function secoes() {
    return D.colecoes.filter(function (c) {
      return c.ativa !== false && c.grupos.some(function (g) { return g.sabores.length; });
    });
  }
  function allSabores() {
    var r = [];
    secoes().forEach(function (c) { c.grupos.forEach(function (g) { g.sabores.forEach(function (x) { r.push(x); }); }); });
    return r;
  }
  // menor preço da seção da capa (capa.colecao), para "a partir de"
  function minPrice() {
    var lista = secoes().filter(function (c) { return !D.capa.colecao || c.id === D.capa.colecao; });
    var m = Infinity, mAll = Infinity;
    lista.forEach(function (c) { c.grupos.forEach(function (g) { g.sabores.forEach(function (x) {
      if (x.naoContaNaCapa) return;
      rowsOf(x).forEach(function (r) {
        if (r.head || typeof r.pay !== "number") return;
        if (r.pay < mAll) mAll = r.pay;
        if (!isOut(x, r.key) && r.pay < m) m = r.pay;
      });
    }); }); });
    return m === Infinity ? mAll : m;
  }

  var ICONS = {
    calendario: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    cartao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 11h20M6 15h4"/></svg>',
    entrega: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>'
  };
  var WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.7-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z"/></svg>';
  var IG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>';

  /* ---------- montagem ---------- */
  function marcaHtml(cls) {
    if (D.marca.logo) return '<img class="logo ' + cls + '" src="' + esc(ver(D.marca.logo)) + '" alt="' + esc(D.marca.nome) + '" width="1000" height="378">';
    var n = D.marca.nome.toLowerCase();
    return '<span class="wordmark ' + cls + '">' + esc(n.slice(0, 4)) + "<b>" + esc(n.slice(4)) + "</b></span>";
  }

  // faixa no topo enquanto a promoção geral estiver valendo
  function faixaPromo() {
    if (!PROMO) return "";
    // itens fora da promoção são citados na própria faixa
    var fora = allSabores().filter(function (x) { return x.semDesconto; }).map(function (x) { return x.nome; });
    return '<div class="bf" role="note"><strong>' + esc(PROMO.nome) + "</strong><span><b>" + PROMO.percentual + "% OFF</b> em todo o cardápio" +
      (PROMO.aviso ? " &middot; " + esc(PROMO.aviso) : "") + "</span>" +
      (fora.length ? "<small>Exceto " + esc(fora.join(", ")) + "</small>" : "") + "</div>";
  }

  function hero() {
    var c = D.capa, d = descCapa();
    var selo = c.selo && c.selo.ativo ? '<span class="chip">' + esc(c.selo.texto) + "</span>" : "";
    var promo = d ? '<span class="chip promo">' + esc(R.textoDesconto(d)) + (d.aviso ? '<span class="av"> &middot; ' + esc(d.aviso) + "</span>" : "") + "</span>" : "";
    var seal = d ? '<div class="seal"><b>' + d.percentual + '%</b><span>OFF</span>' + (d.promo ? "<small>" + esc(d.nome) + "</small>" : "") + "</div>" : "";
    return '<header class="hero"><div class="wrap"><div class="hero-text">' + marcaHtml("hero-logo") + '<div class="chips">' + selo + promo + "</div>" +
      "<h1>" + esc(c.titulo) + " <span>" + esc(c.destaque) + "</span></h1>" +
      '<p class="lede">' + esc(c.frase) + "</p>" +
      '<p class="from">a partir de <b>' + brlHtml(minPrice()) + "</b></p></div>" +
      '<div class="hero-photo"><img src="' + esc(ver(c.foto)) + '" alt="' + esc(c.fotoDescricao) + '" width="720" height="900" loading="lazy" decoding="async">' +
      '<div class="stamp">a partir de<strong>' + brlHtml(minPrice()) + "</strong></div>" + seal + "</div></div></header>";
  }

  function sizesBar() {
    var h = '<div class="sizes"><div class="wrap"><span class="lbl">Tamanhos</span>';
    sizes().forEach(function (s) {
      h += '<span class="size ' + s.toLowerCase() + '"><i>' + esc(s) + "</i> " + esc(D.tamanhos[s]) + "</span>";
    });
    return h + "</div></div>";
  }

  function tabs(lista) {
    if (lista.length < 2) return "";
    return '<nav class="tabs" aria-label="Seções do cardápio"><div class="wrap">' + lista.map(function (c) {
      return '<a href="#col-' + esc(c.id) + '">' + esc(c.aba || c.titulo) + "</a>";
    }).join("") + "</div></nav>";
  }

  function row(sabor, r) {
    if (r.head) {   // cabeçalho de um sabor (nome + descrição); os tamanhos vêm nas linhas seguintes
      return '<div class="sub"><span class="lbl">' + esc(r.label) + "</span>" + (r.desc ? '<span class="rd">' + esc(r.desc) + "</span>" : "") + "</div>";
    }
    var out = isOut(sabor, r.key);
    var det = r.group ? r.group + " " + r.badge : (r.label || r.badge);
    var nome = esc(sabor.nome) + (det ? " (" + esc(det) + ")" : "");
    // com tamanho P/M: bolinha + preço; com sabor/unidade: nome do sabor (se tiver) e preço
    var semPreco = typeof r.price !== "number";   // preço ainda não definido: "Valor sob consulta"
    var precoHtml = semPreco ? '<span class="nop">Valor sob consulta</span>'
      : r.off ? '<span class="pw"><s class="old">' + brlHtml(r.price) + '</s><span class="pr">' + brlHtml(r.pay) + "</span></span>"
      : '<span class="pr">' + brlHtml(r.price) + "</span>";
    var esq = r.badge
      ? '<span class="sz">' + esc(r.badge) + "</span>" + precoHtml
      : '<span class="vl">' + (r.label ? '<span class="lbl">' + esc(r.label) + "</span>" : "") +
        (r.desc ? '<span class="rd">' + esc(r.desc) + "</span>" : "") + precoHtml + "</span>";
    var cls = "row" + (r.badge ? "" : " var") + (r.desc ? " dsc" : "") + (out ? " off" : "");
    if (out) return '<div class="' + cls + '">' + esq + '<span class="soldout">Esgotado</span></div>';
    if (semPreco) {
      var msg = "Olá, " + D.marca.nome + "! Qual o valor de " + sabor.nome + (r.label ? " (" + r.label + ")" : "") + "?";
      return '<div class="' + cls + '">' + esq + '<a class="ask" href="https://wa.me/' + D.contato.whatsapp + "?text=" + encodeURIComponent(msg) + '" target="_blank" rel="noopener">Perguntar</a></div>';
    }
    return '<div class="' + cls + '">' + esq +
      '<div class="step" data-id="' + esc(sabor.id) + '" data-size="' + esc(r.key) + '">' +
      '<button type="button" class="b minus" aria-label="Tirar um ' + nome + '" disabled>&minus;</button>' +
      // itens com preço de atacado deixam digitar a quantidade (ex.: 30 lembrancinhas)
      (sabor.atacado
        ? '<input class="q" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" value="0" aria-label="Quantidade de ' + nome + '">'
        : '<output class="q" aria-live="polite">0</output>') +
      '<button type="button" class="b plus" aria-label="Adicionar um ' + nome + '">+</button></div></div>';
  }

  // aviso do preço de atacado, abaixo das linhas de preço
  function atacadoHtml(sabor) {
    var a = sabor.atacado;
    if (!a) return "";
    return '<p class="atac">Acima de ' + a.acimaDe + " unidades: <b>" + brlHtml(R.pagar(a.preco, sabor.__d)) + "</b> cada</p>" +
      (sabor.__fora ? '<p class="fora">Não entra nos ' + esc(sabor.__fora) + "</p>" : "");
  }

  // item sem preço definido: leva o cliente a perguntar o valor no WhatsApp
  function consulta(sabor) {
    var msg = "Olá, " + D.marca.nome + "! Qual o valor do " + sabor.nome + "?";
    return '<div class="row consult"><span class="vl"><span class="lbl">Valor sob consulta</span></span>' +
      '<a class="ask" href="https://wa.me/' + D.contato.whatsapp + "?text=" + encodeURIComponent(msg) + '" target="_blank" rel="noopener">Perguntar</a></div>';
  }

  function card(sabor, wide) {
    var out = allOut(sabor);
    var media;
    if (sabor.foto) {
      var alt = sabor.fotoDescricao || sabor.nome;
      var foco = typeof sabor.fotoFoco === "number" ? ' style="object-position:50% ' + Math.round(sabor.fotoFoco * 100) + '%"' : "";
      media = '<button type="button" class="zoom" data-src="' + esc(ver(sabor.foto)) + '" data-alt="' + esc(alt) + '" aria-label="Ver foto de ' + esc(sabor.nome) + ' maior">' +
        '<img src="' + esc(ver(mini(sabor.foto))) + '" srcset="' + esc(ver(mini(sabor.foto))) + ' 260w, ' + esc(ver(sabor.foto)) + ' 720w" sizes="(max-width: 719px) 108px, 340px" alt="' + esc(alt) + '" width="260" height="260" loading="lazy" decoding="async"' + foco + "></button>";
    } else {
      media = '<div class="tile tile-' + esc(sabor.cartao || "leite") + '" aria-hidden="true"><span>' + esc(sabor.nome) + "</span></div>";
    }
    var rotulo = sabor.destaque || sabor.__tag;
    var tag = rotulo ? '<span class="tag">' + esc(rotulo) + "</span>" : "";
    if (sabor.__d) tag += '<span class="offtag">' + esc(R.textoDesconto(sabor.__d)) + "</span>";
    var badge = out ? '<span class="out-badge">Esgotado</span>' : "";
    var linhas = rowsOf(sabor);
    var rows = sabor.consultar || !linhas.length ? consulta(sabor) : linhas.map(function (r) { return row(sabor, r); }).join("");
    return '<article class="card' + (wide ? " wide" : "") + (out ? " out" : "") + '">' +
      '<div class="media">' + media + tag + badge + "</div>" +
      '<div class="body"><h3>' + esc(sabor.nome) + "</h3>" + (sabor.descricao ? '<p class="desc">' + esc(sabor.descricao) + "</p>" : "") + rows + atacadoHtml(sabor) + "</div></article>";
  }

  function grupo(c, g) {
    var single = g.sabores.length === 1;
    var id = "h-" + esc(c.id) + "-" + esc(g.id);
    var cab = g.titulo || g.subtitulo
      ? '<div class="sec-head">' + (g.titulo ? '<h3 id="' + id + '">' + esc(g.titulo) + "</h3>" : "") +
        (g.subtitulo ? "<p>" + esc(g.subtitulo).replace("+", "<b>+</b>") + "</p>" : "") + "</div>"
      : "";
    return '<div class="grupo"' + (g.titulo ? ' role="group" aria-labelledby="' + id + '"' : "") + ">" + cab +
      '<div class="grid' + (single ? " single" : "") + " n" + g.sabores.length + '">' + g.sabores.map(function (x) { return card(x, single); }).join("") + "</div></div>";
  }

  function secao(c) {
    var d = R.descontoDe(c, D);
    var promo = d ? '<span class="col-off">' + esc(R.textoDesconto(d)) + (d.aviso ? " &middot; " + esc(d.aviso) : "") + "</span>" : "";
    return '<section class="colecao block" id="col-' + esc(c.id) + '" aria-labelledby="t-' + esc(c.id) + '">' +
      '<div class="col-head"><h2 id="t-' + esc(c.id) + '">' + esc(c.titulo) + "</h2>" + promo + (c.subtitulo ? "<p>" + esc(c.subtitulo) + "</p>" : "") + "</div>" +
      c.grupos.filter(function (g) { return g.sabores.length; }).map(function (g) { return grupo(c, g); }).join("") + "</section>";
  }

  function info() {
    var items = D.regras.map(function (r) {
      return "<div>" + (ICONS[r.icone] || "") + "<strong>" + esc(r.titulo) + "</strong><p>" +
        esc(r.texto.replace("{taxa}", String(D.entrega.taxa))).replace("R$ ", function () { return "R$&nbsp;"; }) + "</p></div>";
    }).join("");
    var wa = "https://wa.me/" + D.contato.whatsapp;
    return '<section class="block" aria-labelledby="h-info"><div class="sec-head"><h2 id="h-info">Como funciona</h2></div>' +
      '<div class="info">' + items + "</div>" +
      '<div class="contact"><div><h2>' + esc(D.contatoTitulo) + " <span>" + esc(D.contatoDestaque) + "</span></h2><p>" + esc(D.contatoTexto) + "</p></div>" +
      '<div class="links"><div class="lnk">' + WA_ICON +
      '<a id="whats-num" href="' + wa + '" target="_blank" rel="noopener">' + esc(D.contato.whatsappTexto) + "</a>" +
      '<button type="button" class="copy" id="copy-num">Copiar</button></div>' +
      '<a class="lnk" href="https://instagram.com/' + esc(D.marca.instagram) + '" target="_blank" rel="noopener">' + IG_ICON + "@" + esc(D.marca.instagram) + "</a></div></div></section>";
  }

  function footer() {
    return '<footer><div class="wrap">' + marcaHtml("foot-logo") + "<p>" + esc(D.marca.slogan) + " &middot; " + esc(D.marca.cidade) + "</p></div></footer>";
  }

  function bar() {
    return '<div class="bar"><div class="bar-in"><div class="sum">' +
      '<div class="t" id="total" hidden></div>' +
      '<div class="s" id="sub">Toque no <b>+</b> pra montar</div>' +
      '<button type="button" class="clear" id="clear" hidden>Limpar</button></div>' +
      '<a class="go" id="go" href="https://wa.me/' + D.contato.whatsapp + '" target="_blank" rel="noopener">' + WA_ICON + "<span>Pedir no WhatsApp</span></a></div></div>" +
      '<div class="lb" id="lb" hidden><button type="button" class="lb-x" aria-label="Fechar foto">&times;</button><img alt=""></div>';
  }

  /* ---------- pedido ---------- */
  function render() {
    var lines = [], items = 0, sub = 0, temDesc = false;
    allSabores().forEach(function (x) {
      var pediu = false;
      rowsOf(x).forEach(function (r) {
        var q = cart[key(x.id, r.key)] || 0;
        if (r.head || !q || isOut(x, r.key) || typeof r.pay !== "number") return;
        var unit = R.precoUnidade(x, r, q);        // pre\u00e7o de atacado quando a quantidade passa do limite
        var price = R.arred(unit * q);
        items += q; sub = R.arred(sub + price); pediu = true;
        if (r.off) temDesc = x.__d;
        var det = r.group ? r.group + " " + r.badge : (r.badge || r.label);
        lines.push("\u2022 " + q + "x " + (x.nomePedido || x.nome) + (det ? " (" + det + ")" : "") + " \u2013 " + brl(price) +
          (unit !== r.pay ? " (" + brl(unit) + " cada)" : ""));
      });
      if (pediu && x.notaPedido) lines.push("   " + x.notaPedido);
    });
    document.querySelectorAll(".step").forEach(function (el) {
      var q = cart[key(el.dataset.id, el.dataset.size)] || 0;
      var campo = el.querySelector(".q");
      if (campo.tagName === "INPUT") { if (campo !== document.activeElement) campo.value = q; }
      else campo.textContent = q;
      el.querySelector(".minus").disabled = q === 0;
    });
    // destaca o aviso de atacado quando ele já está valendo
    document.querySelectorAll(".card").forEach(function (c) {
      var aviso = c.querySelector(".atac"), campo = c.querySelector("input.q");
      if (!aviso || !campo) return;
      var id = c.querySelector(".step").dataset.id;
      var x = allSabores().filter(function (k) { return k.id === id; })[0];
      var q = 0; rowsOf(x).forEach(function (r) { q = Math.max(q, cart[key(id, r.key)] || 0); });
      aviso.classList.toggle("on", q > x.atacado.acimaDe);
    });
    var total = document.getElementById("total"), s = document.getElementById("sub"),
        go = document.getElementById("go"), clr = document.getElementById("clear"), msg;
    if (items) {
      total.hidden = false;
      total.textContent = brl(R.arred(sub + FEE));
      s.textContent = items + (items > 1 ? " itens" : " item") + " + entrega " + brl(FEE).replace(" ", " ");
      clr.hidden = false;
      msg = "Ol\u00e1, " + D.marca.nome + "! Quero fazer um pedido:\n\n" + lines.join("\n") +
        "\n\nSubtotal: " + brl(sub) + (temDesc ? " (já com o desconto " + (temDesc.promo ? "de " + temDesc.nome + ", " + temDesc.texto : "do Especial de fim de ano") + ")" : "") +
        "\nEntrega: " + brl(FEE) + "\nTotal: " + brl(R.arred(sub + FEE)) +
        "\n\nNome:\nEndere\u00e7o:\nDia da entrega:";
    } else {
      total.hidden = true;
      total.textContent = "";
      s.innerHTML = "Toque no <b>+</b> pra montar";
      clr.hidden = true;
      msg = "Ol\u00e1, " + D.marca.nome + "! Vi o card\u00e1pio e quero fazer um pedido.";
    }
    go.href = "https://wa.me/" + D.contato.whatsapp + "?text=" + encodeURIComponent(msg);
  }

  function fechaFoto() {
    var lb = document.getElementById("lb");
    lb.hidden = true;
    document.documentElement.classList.remove("lb-open");
  }

  function start() {
    var lista = secoes();
    document.getElementById("app").innerHTML = faixaPromo() + hero() + sizesBar() + tabs(lista) +
      '<main class="wrap">' + lista.map(secao).join("") + info() + "</main>" + footer() + bar();

    document.addEventListener("click", function (e) {
      var z = e.target.closest(".zoom");
      if (z) {
        var lb = document.getElementById("lb"), im = lb.querySelector("img");
        im.src = z.dataset.src; im.alt = z.dataset.alt;
        lb.hidden = false;
        document.documentElement.classList.add("lb-open");
        lb.querySelector(".lb-x").focus();
        return;
      }
      if (e.target.closest("#lb")) { fechaFoto(); return; }
      var b = e.target.closest(".b");
      if (!b) return;
      var st = b.closest(".step"), k = key(st.dataset.id, st.dataset.size);
      var q = (cart[k] || 0) + (b.classList.contains("plus") ? 1 : -1);
      cart[k] = Math.max(0, Math.min(st.querySelector("input.q") ? 200 : 20, q));
      render();
    });
    // quantidade digitada (itens com preço de atacado)
    document.addEventListener("input", function (e) {
      if (!e.target.matches("input.q")) return;
      var st = e.target.closest(".step"), limpo = e.target.value.replace(/\D/g, "");
      var q = Math.min(200, parseInt(limpo, 10) || 0);
      e.target.value = limpo === "" ? "" : q;
      cart[key(st.dataset.id, st.dataset.size)] = q;
      render();
    });
    document.addEventListener("focusin", function (e) { if (e.target.matches("input.q")) e.target.select(); });
    document.addEventListener("focusout", function (e) {
      if (!e.target.matches("input.q")) return;
      var st = e.target.closest(".step");
      e.target.value = cart[key(st.dataset.id, st.dataset.size)] || 0;
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") fechaFoto(); });
    document.getElementById("clear").addEventListener("click", function () { cart = {}; render(); });
    document.getElementById("copy-num").addEventListener("click", function (e) {
      var btn = e.currentTarget, txt = document.getElementById("whats-num").textContent;
      var done = function () { btn.textContent = "Copiado"; setTimeout(function () { btn.textContent = "Copiar"; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, function () {});
    });
    render();
  }

  start();
})();
