(function () {
  var d = document, WA = '5521984787029';
  var reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero: a peça nasce da fumaça de tinta ----------
     Fundo: shader de fumaça (Fernando Fernandes) ao vivo no desktop, MP4 no celular.
     Peça: dissolução por ruído de tinta, 1,5 s, ciclo de 5 s; a borda se desfaz na fumaça. */
  var hero = d.getElementById('inicio');
  var OB = [{"n": "retrato", "p": "Retrato", "e": "Realismo preto e cinza", "alt": "Retrato realista de um homem sorrindo, em preto e cinza"}, {"n": "leao", "p": "Leão", "e": "Realismo preto e cinza", "alt": "Leão em realismo preto e cinza tatuado no braço"}, {"n": "caveira", "p": "Mulher e caveira", "e": "Realismo preto e cinza", "alt": "Rosto de mulher com máscara de caveira tatuado no braço"}, {"n": "maos", "p": "Mãos em oração", "e": "Peito fechado", "alt": "Mãos em oração entre rosas tatuadas no peito"}, {"n": "lobo", "p": "Lobo", "e": "Realismo preto e cinza", "alt": "Lobo de olhos azuis tatuado no antebraço"}, {"n": "flores", "p": "Caveira com flores", "e": "Preto e cinza", "alt": "Caveira entre flores tatuada no ombro"}, {"n": "indigena", "p": "Indígena", "e": "Realismo preto e cinza", "alt": "Mulher indígena de cocar tatuada no braço"}];
  var CICLO = 5000, DISS = 1500;
  var celular = matchMedia('(max-width:900px), (hover:none)');
  var fum = d.getElementById('hFumaca'), vid = d.getElementById('hVideo');
  function fundo() {
    if (celular.matches) {
      var src = innerHeight > innerWidth ? vid.dataset.emPe : vid.dataset.deitado;
      if (vid.getAttribute('src') !== src) { vid.src = src; vid.load(); }
      vid.hidden = false; fum.hidden = true;
      if (!reduz) { var pl = vid.play(); if (pl && pl.catch) pl.catch(function () {}); }
      vid.addEventListener('playing', function () { vid.classList.add('pronto'); }, { once: true });
      return;
    }
    vid.hidden = true; vid.pause && vid.pause(); fum.hidden = false;
    if (fum._ok || !window.tintaGL) return;
    var t = window.tintaGL(fum); if (!t) return; fum._ok = true;
    var vis = true; new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(hero);
    var t0 = performance.now();
    (function q(agora) {
      if (vis && !celular.matches && !d.hidden) {
        var w = Math.max(1, Math.round(fum.clientWidth * .55)), h = Math.max(1, Math.round(fum.clientHeight * .55));
        if (fum.width !== w || fum.height !== h) { fum.width = w; fum.height = h; }
        t.desenhar(reduz ? 1 : ((agora - t0) / 1000 / 20) * Math.PI * 2, .35); fum.classList.add('pronto');
      }
      if (!reduz) requestAnimationFrame(q);
    })(t0);
  }
  fundo(); celular.addEventListener ? celular.addEventListener('change', fundo) : celular.addListener(fundo);
  addEventListener('orientationchange', function () { setTimeout(fundo, 300); });

  var img = d.getElementById('hImg'), cv = d.getElementById('hPeca');
  var fP = d.getElementById('hFicha'), hP = d.getElementById('hP'), hE = d.getElementById('hE');
  var gl = !reduz && cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  var FS = 'precision mediump float;uniform sampler2D A,B;uniform float p,t,temA;varying vec2 v;' +
    'float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}' +
    'float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float fbm(vec2 q){float s=0.,b=.5;mat2 R=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){s+=b*n(q);q=R*q*2.03;b*=.5;}return s;}' +
    'void main(){vec2 u=v;float z=fbm(u*vec2(2.6,3.25)+vec2(t*.04,-t*.07));' +
    'z=clamp((z-.3)/.42,0.,1.)*.88+.12*length(u-.5)*1.4;float th=p*1.3-.15;float mB=clamp((th-z)/.11+.5,0.,1.);' +
    'float fr=exp(-pow((th-z)/.045,2.))*(1.-p*p);' +
    'vec4 a=texture2D(A,u),b=texture2D(B,u);vec3 c=mix(a.rgb,b.rgb,mB);float al=mix(temA,1.,mB);' +
    'c=mix(c,vec3(.86,.84,.8),fr*.55);al=max(al,fr*.6);' +
    'float e=min(min(u.x,1.-u.x),min(u.y,1.-u.y))+(fbm(u*7.+t*.05)-.5)*.09;float f=smoothstep(.0,.13,e);' +
    'gl_FragColor=vec4(c*al*f,al*f);}';
  var prog, uP, uT, uTemA, texA, texB, temA = 0, atual = -1, t0h = performance.now();
  function textura(im) {
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tx;
  }
  function prepGL() {
    var sh = function (tp, s) { var o = gl.createShader(tp); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
    var vs = sh(gl.VERTEX_SHADER, 'attribute vec2 q;varying vec2 v;void main(){v=q*.5+.5;gl_Position=vec4(q,0.,1.);}'), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var l = gl.getAttribLocation(prog, 'q'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    uP = gl.getUniformLocation(prog, 'p'); uT = gl.getUniformLocation(prog, 't'); uTemA = gl.getUniformLocation(prog, 'temA');
    gl.uniform1i(gl.getUniformLocation(prog, 'A'), 0); gl.uniform1i(gl.getUniformLocation(prog, 'B'), 1);
    return true;
  }
  function desenha(p) {
    var w = Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)), h = Math.round(cv.clientHeight * Math.min(devicePixelRatio || 1, 2));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA || texB);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB);
    gl.uniform1f(uP, p); gl.uniform1f(uT, (performance.now() - t0h) / 1000); gl.uniform1f(uTemA, temA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function carrega(o, cb) { if (o.im && o.im.complete) return cb(o.im); var im = o.im || new Image(); o.im = im; im.onload = function () { cb(im); }; if (!im.src) im.src = 'img/h/' + o.n + '.webp'; }
  function proxima(i) {
    var o = OB[i];
    carrega(o, function (im) {
      if (texA && texA !== texB) gl.deleteTexture(texA);
      texA = texB; temA = texA ? 1 : 0; texB = textura(im);
      if (atual >= 0) { fP.classList.add('troca'); setTimeout(function () { hP.textContent = o.p; hE.textContent = o.e; fP.classList.remove('troca'); }, 280); }
      atual = i; img.alt = o.alt;
      var s = performance.now();
      (function q(agora) {
        var p = Math.min((agora - s) / DISS, 1); desenha(p * p * (3 - 2 * p));
        if (p < 1) requestAnimationFrame(q);
      })(s);
    });
  }
  if (gl && prepGL()) {
    hero.classList.add('gl');
    OB.forEach(function (o, i) { if (i) carrega(o, function () {}); });
    var vis2 = true; new IntersectionObserver(function (e) { vis2 = e[0].isIntersecting; }).observe(cv);
    setTimeout(function () { proxima(0); }, 200);
    setInterval(function () { if (!vis2 || d.hidden) return; proxima((atual + 1) % OB.length); }, CICLO);
    addEventListener('resize', function () { if (texB) desenha(1); });
  }
  requestAnimationFrame(function () { setTimeout(function () { hero.classList.add('pronto'); }, 30); });

  /* ---------- topo e gaveta ---------- */
  var topo = d.getElementById('topo'), gav = d.getElementById('gaveta'), burger = d.getElementById('burger');
  function rolar() { topo.classList.toggle('solido', scrollY > 30); }
  addEventListener('scroll', rolar, { passive: true }); rolar();
  function gaveta(a) { gav.hidden = !a; burger.setAttribute('aria-expanded', a); burger.setAttribute('aria-label', a ? 'Fechar menu' : 'Abrir menu'); d.body.style.overflow = a ? 'hidden' : ''; }
  burger.addEventListener('click', function () { gaveta(gav.hidden); });
  gav.addEventListener('click', function (e) { if (e.target.closest('a')) gaveta(false); });

  /* ---------- entrada ao rolar ---------- */
  var io = new IntersectionObserver(function (es) {
    var meio = innerWidth / 2; es.forEach(function (e) { if (!e.isIntersecting) return; var r = e.boundingClientRect, dist = Math.abs(r.left + r.width / 2 - meio) / meio; e.target.style.transitionDelay = Math.round(Math.min(1, dist) * 240) + 'ms'; e.target.classList.add('vis'); io.unobserve(e.target); });
  }, { rootMargin: '0px 0px -6% 0px' });
  function observar() { d.querySelectorAll('.rev:not(.vis),.item:not(.vis)').forEach(function (el) { io.observe(el); }); }

  /* ---------- portfólio ---------- */
  var grade = d.getElementById('grade'), mais = d.getElementById('mais'), filtro = 'todos';
  var passoN = matchMedia('(max-width:640px)').matches ? 12 : 24, limite = passoN;
  OBRAS.forEach(function (p, i) {
    var f = d.createElement('figure'); f.className = 'item'; f.tabIndex = 0; f.dataset.i = i;
    f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Ampliar: ' + p.t);
    f.innerHTML = '<div class="fr"><img src="img/p/' + p.c + '.webp" alt="' + p.t + ', tatuagem de Santiago Tattoo" width="720" height="900"></div>';
    grade.appendChild(f);
  });
  var itens = [].slice.call(grade.children);
  function visiveis() { return itens.filter(function (el) { return filtro === 'todos' || OBRAS[el.dataset.i].f === filtro; }); }
  function aplicar() {
    var v = visiveis();
    itens.forEach(function (el) { el.classList.add('sai'); });
    v.forEach(function (el, k) { if (k < limite) el.classList.remove('sai'); });
    mais.hidden = v.length <= limite;
    observar();
  }
  aplicar(); observar();
  mais.addEventListener('click', function () { limite += passoN; aplicar(); });

  /* lightbox */
  var lb = d.getElementById('lb'), lbImg = d.getElementById('lbImg'), lbCap = d.getElementById('lbCap'), at = 0, lista = [];
  function abrirLb(i) { lista = visiveis().map(function (el) { return +el.dataset.i; }); at = Math.max(0, lista.indexOf(i)); mostrar(); lb.hidden = false; d.body.style.overflow = 'hidden'; }
  function mostrar() { var p = OBRAS[lista[at]]; lbImg.src = 'img/g/' + p.c + '.webp'; lbImg.alt = p.t + ', tatuagem de Santiago Tattoo'; lbCap.textContent = p.t; }
  function passo(n) { at = (at + n + lista.length) % lista.length; mostrar(); }
  function fechar() { lb.hidden = true; d.body.style.overflow = ''; }
  grade.addEventListener('click', function (e) { var f = e.target.closest('.item'); if (f) abrirLb(+f.dataset.i); });
  grade.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { var f = e.target.closest('.item'); if (f) { e.preventDefault(); abrirLb(+f.dataset.i); } } });
  d.getElementById('lbX').onclick = fechar;
  d.getElementById('lbP').onclick = function () { passo(-1); };
  d.getElementById('lbS').onclick = function () { passo(1); };
  lb.addEventListener('click', function (e) { if (e.target === lb) fechar(); });
  addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') fechar(); if (e.key === 'ArrowLeft') passo(-1); if (e.key === 'ArrowRight') passo(1);
  });
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 45) passo(dx < 0 ? 1 : -1); tx = null; });

  /* "Quero uma assim": preenche a ideia e leva ao formulário */
  var form = d.getElementById('form'), erro = d.getElementById('erro'), ideia = d.getElementById('ideia');
  d.getElementById('lbQuero').addEventListener('click', function () {
    var p = OBRAS[lista[at]];
    ideia.value = 'Quero uma tatuagem parecida com "' + p.t + '", que vi no seu portfólio. ';
    var mapa = {"pb": "Realismo preto e cinza", "fl": "Floral e fine line", "cor": "Colorido"};
    var r = form.querySelector('input[name=estilo][value="' + mapa[p.f] + '"]'); if (r) r.checked = true;
    fechar();
    form.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function () { form.nome.focus({ preventScroll: true }); }, 700);
  });

  d.querySelectorAll('[data-quero]').forEach(function (b) {
    b.addEventListener('click', function () {
      ideia.value = b.getAttribute('data-quero') + ' ';
      var v = b.getAttribute('data-estilo'); if (v) { var r = form.querySelector('input[name=estilo][value="' + v + '"]'); if (r) r.checked = true; }
      form.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' });
      setTimeout(function () { form.nome.focus({ preventScroll: true }); }, 700);
    });
  });

  /* ---------- pedido pelo WhatsApp ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(form), nome = (f.get('nome') || '').trim();
    if (!nome) { erro.hidden = false; form.nome.focus(); return; }
    erro.hidden = true;
    var l = ['Olá, Santiago! Sou *' + nome + '* e quero um orçamento.', '',
      '*Estilo:* ' + f.get('estilo'),
      '*Cobertura:* ' + f.get('cob'),
      '*Local:* ' + ((f.get('local') || '').trim() || 'a definir'),
      '*Tamanho:* ' + f.get('tamanho'),
      '*Disponibilidade:* ' + f.get('quando')];
    var txt = (f.get('ideia') || '').trim();
    if (txt) l.push('', '*Ideia:* ' + txt);
    l.push('', '(pedido enviado pelo site)');
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(l.join('\n')), '_blank', 'noopener');
  });
})();
