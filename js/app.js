/* Clínica Modula Dor · interações */
(() => {
  const WA_NUMBER = "556136863456";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = () => matchMedia("(max-width: 860px)").matches;

  /* ---------------- header ---------------- */
  const top = $("#top");
  const onScroll = () => top.classList.toggle("is-solid", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const burger = $(".top__burger");
  burger.addEventListener("click", () => {
    const open = top.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", open);
  });
  $$(".top__nav a").forEach(a => a.addEventListener("click", () => { top.classList.remove("is-open"); burger.setAttribute("aria-expanded", false); }));

  /* ---------------- wave engine ---------------- */
  const CALM = [127, 230, 207], PAIN = [242, 84, 107], LILAC = [183, 179, 240];
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  // 1D value noise
  const perm = Array.from({ length: 512 }, (_, i) => Math.sin(i * 127.1 + 311.7) * 43758.5453 % 1);
  const noise = x => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    const a = perm[(i & 255)], b = perm[((i + 1) & 255)];
    return a + (b - a) * u; // -1..1 approx
  };

  function Wave(canvas, opts = {}) {
    const ctx = canvas.getContext("2d");
    const st = Object.assign({ chaos: .8, target: .8, amp: .32, freq: 1, lines: 3, speed: 1, glow: true }, opts);
    let w = 0, h = 0, dpr = 1, t = 0, visible = true, raf = 0;
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const y = (x, layer, c) => {
      const k = st.freq, mid = h / 2, A = h * st.amp;
      const calm = Math.sin(x * .006 * k + t * .9 + layer * .9) * .55 + Math.sin(x * .0023 * k - t * .4 + layer) * .25;
      const n1 = noise(x * .045 * k + t * 2.2 + layer * 30);
      const n2 = noise(x * .12 * k - t * 3.4 + layer * 70);
      // spikes: sharp peaks travelling
      let spike = 0;
      for (let s = 0; s < 4; s++) {
        const p = ((s * 0.27 + t * .045 * (s % 2 ? 1 : -1.3)) % 1 + 1) % 1 * w;
        const d = (x - p) / (14 + s * 4);
        spike += Math.exp(-d * d) * (s % 2 ? -1 : 1) * (1.1 + s * .15);
      }
      const chaotic = n1 * .9 + n2 * .55 + spike * 1.2;
      const amp = (1 - c) * .55 + c * 1;
      return mid + A * amp * (calm * (1 - c * .6) + chaotic * c * .85) * (layer ? .75 / layer + .2 : 1);
    };
    const draw = () => {
      st.chaos += (st.target - st.chaos) * .06;
      const c = st.chaos;
      ctx.clearRect(0, 0, w, h);
      for (let L = st.lines - 1; L >= 0; L--) {
        const col = L === 0 ? mix(CALM, PAIN, Math.min(1, c * 1.15)) : mix(LILAC, PAIN, c * .6);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 3) { const yy = y(x, L, c); x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
        ctx.lineWidth = L === 0 ? 2.6 : 1.3;
        ctx.strokeStyle = rgba(col, L === 0 ? 1 : .35 - L * .07);
        if (st.glow && L === 0) { ctx.shadowColor = rgba(col, .7); ctx.shadowBlur = 16; } else ctx.shadowBlur = 0;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      t += .016 * st.speed * (0.6 + c * 1.1);
    };
    const loop = () => { if (visible) draw(); raf = requestAnimationFrame(loop); };
    resize(); addEventListener("resize", resize);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    if (reduce) { st.chaos = st.target; draw(); st.set = () => {}; }
    else loop();
    return {
      set(v) { st.target = Math.max(0, Math.min(1, v)); if (reduce) { st.chaos = st.target; draw(); } },
      opts(o) { Object.assign(st, o); if (reduce) draw(); },
      resize
    };
  }

  /* ---------------- hero modulator ---------------- */
  const heroWave = Wave($("#heroWave"), { chaos: 1, target: 1, amp: .3 });
  const range = $("#modRange"), modValue = $("#modValue"), modCaption = $("#modCaption");
  const hero = $(".hero"), firstLine = $(".hero__line");
  const captions = [
    [1.5, "Silêncio: a dor deixou de mandar no seu dia."],
    [3.5, "Sinal baixo: a dor aparece, mas não decide por você."],
    [6.5, "Sinal moderado: atrapalha o trabalho e o sono."],
    [8.6, "Sinal intenso: a dor ocupa o dia inteiro."],
    [10.1, "Sinal máximo: é crise. Fale com a gente agora."]
  ];
  const sigColor = v => { const c = mix(CALM, PAIN, v / 10); return `rgb(${c})`; };
  function setHero(v) {
    v = +v;
    heroWave.set(v / 10);
    modValue.textContent = Math.round(v);
    const col = sigColor(v);
    range.style.setProperty("--sig", col);
    modValue.parentElement.style.setProperty("--sig", col);
    firstLine.style.color = col;
    const k = Math.max(0, Math.min(1, (0.75 - v / 10) / 0.5)); hero.style.setProperty("--calm-o", (k * k * (3 - 2 * k)).toFixed(3));
    modCaption.textContent = captions.find(([lim]) => v < lim)[1];
  }
  range.addEventListener("input", e => { range.dataset.touched = 1; setHero(e.target.value); });
  setHero(range.value);
  // orchestrated intro: sinal sobe ao máximo e cede um pouco, mostrando que é controlável
  if (!reduce) {
    let start = null; const from = 10, to = 7.4, dur = 2200;
    setHero(from); range.value = from;
    const intro = ts => {
      if (range.dataset.touched) return;
      if (!start) start = ts + 900;
      const p = Math.max(0, Math.min(1, (ts - start) / dur));
      const e = 1 - Math.pow(1 - p, 3);
      const v = from + (to - from) * e;
      range.value = v; setHero(v);
      if (p < 1 && !range.dataset.touched) requestAnimationFrame(intro);
    };
    requestAnimationFrame(intro);
    range.addEventListener("pointerdown", () => range.dataset.touched = 1, { once: true });
  }

  /* ---------------- dores ---------------- */
  const shapes = {
    migraine: i => 20 - Math.max(0, Math.sin(i * .55)) ** 6 * 17 + Math.sin(i * 1.7) * 1.2,
    tension: i => 13 + Math.sin(i * 2.6) * 3 + Math.sin(i * .3) * 1.5,
    back: i => 22 - Math.exp(-((i - 22) ** 2) / 60) * 15 + Math.sin(i * .9) * 1.5,
    diffuse: i => 20 + Math.sin(i * 1.3) * 6 * Math.sin(i * .37) + Math.cos(i * 2.9) * 3,
    chronic: i => 11 + Math.sin(i * .8) * 4 + Math.sin(i * 2.2) * 1.5,
    acute: i => 26 - Math.exp(-((i - 26) ** 2) / 6) * 23 + Math.sin(i * 1.1),
  };
  const shapePath = k => Array.from({ length: 41 }, (_, i) => `${i ? "L" : "M"}${(i * 5).toFixed(1)} ${shapes[k](i).toFixed(1)}`).join(" ");
  const painBtns = $$(".pains__list [role=tab]");
  const painPath = $("#painMeterPath"), painLabel = $("#painMeterLabel");
  function selectPain(btn, focus) {
    painBtns.forEach(b => { b.setAttribute("aria-selected", b === btn); b.tabIndex = b === btn ? 0 : -1; });
    $$("[data-pain-img]").forEach(img => img.classList.toggle("is-on", img.dataset.painImg === btn.dataset.pain));
    painPath.setAttribute("d", shapePath(btn.dataset.shape));
    painLabel.textContent = $(".pains__name", btn).textContent.split(" e ")[0];
    if (focus) btn.focus();
  }
  painBtns.forEach((b, i) => {
    b.addEventListener("click", () => selectPain(b));
    b.addEventListener("keydown", e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); selectPain(painBtns[(i + d + painBtns.length) % painBtns.length], true); }
    });
  });
  selectPain(painBtns[0]);

  /* ---------------- momento (switch) ---------------- */
  const sw = $(".switch"), swTabs = $$('[role=tab]', sw), glider = $(".switch__glider");
  function placeGlider(i) {
    glider.style.transform = isMobile() ? `translateY(${i * 100}%)` : `translateX(${i * 100}%)`;
    glider.style.background = ["#16183F", "#2F3373", "#1F6F63"][i];
  }
  function selectMoment(i, focus) {
    swTabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
      const p = document.getElementById(t.getAttribute("aria-controls"));
      p.hidden = !on; p.classList.toggle("is-on", on);
    });
    placeGlider(i);
    if (focus) swTabs[i].focus();
  }
  swTabs.forEach((t, i) => {
    t.addEventListener("click", () => selectMoment(i));
    t.addEventListener("keydown", e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); selectMoment((i + d + 3) % 3, true); }
    });
  });
  addEventListener("resize", () => placeGlider(swTabs.findIndex(t => t.getAttribute("aria-selected") === "true")));
  selectMoment(0);

  /* ---------------- mesa de modulação ---------------- */
  const channels = [
    { t: "Terapia manual", d: "Técnicas feitas com as mãos para liberar tensões musculares, melhorar a mobilidade e diminuir a sensibilidade de regiões que doem há muito tempo.", g: "Indicada para coluna, pescoço, ombros e dor de cabeça tensional", w: { freq: .7, amp: .26, chaos: .2 } },
    { t: "Neuromodulação", d: "Estimulação elétrica, incluindo a estimulação transcraniana por corrente contínua (TDCS), para ajustar a forma como o cérebro e os nervos processam a dor.", g: "Indicada para dor crônica, fibromialgia e enxaqueca", w: { freq: 2.2, amp: .22, chaos: .12 } },
    { t: "Biofeedback", d: "Sensores mostram em tempo real a tensão dos seus músculos. Você aprende a perceber e a soltar essa tensão, um recurso que leva para a vida.", g: "Indicado para dor de cabeça tensional e dor cervical", w: { freq: 1.2, amp: .3, chaos: .35 } },
    { t: "Laserterapia", d: "Luz de baixa intensidade que ajuda a reduzir a inflamação e a dor e acelera a recuperação dos tecidos.", g: "Indicada para dores musculares, articulares e tendinites", w: { freq: 3.4, amp: .14, chaos: .05 } },
    { t: "Ortotripsia", d: "Ondas de choque aplicadas sobre os pontos de dor para estimular a regeneração e desativar pontos-gatilho musculares.", g: "Indicada para dores musculares crônicas, tendões e fáscia plantar", w: { freq: .5, amp: .34, chaos: .55 } },
  ];
  const chWave = Wave($("#chWave"), { chaos: .2, target: .2, amp: .26, freq: .7, lines: 2 });
  const chBtns = $$(".ch"), screen = $(".console__screen");
  function selectCh(i, focus) {
    const c = channels[i];
    chBtns.forEach((b, k) => { b.classList.toggle("is-on", k === i); b.setAttribute("aria-selected", k === i); b.tabIndex = k === i ? 0 : -1; });
    $("#chTitle").textContent = c.t; $("#chText").textContent = c.d; $("#chTag").textContent = c.g;
    screen.classList.remove("is-swap"); void screen.offsetWidth; screen.classList.add("is-swap");
    chWave.opts({ freq: c.w.freq, amp: c.w.amp }); chWave.set(c.w.chaos);
    if (focus) chBtns[i].focus();
  }
  chBtns.forEach((b, i) => {
    b.addEventListener("click", () => selectCh(i));
    b.addEventListener("keydown", e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); selectCh((i + d + 5) % 5, true); }
    });
  });
  chBtns.forEach((b, i) => b.tabIndex = i ? -1 : 0);

  /* ---------------- reveal observers ---------------- */
  const once = (el, fn, th = .35) => new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { fn(); o.disconnect(); } }), { threshold: th }).observe(el);
  once($(".console"), () => $(".console").classList.add("is-live"), .1);

  // dial
  const ticks = $(".dial__ticks");
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, big = i % 5 === 0, r1 = big ? 146 : 150, r2 = 158;
    const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
    l.setAttribute("x1", 160 + Math.cos(a) * r1); l.setAttribute("y1", 160 + Math.sin(a) * r1);
    l.setAttribute("x2", 160 + Math.cos(a) * r2); l.setAttribute("y2", 160 + Math.sin(a) * r2);
    if (big) l.classList.add("big");
    ticks.appendChild(l);
  }
  const slow = $(".slow"), dialNum = $("#dialNum");
  once(slow, () => {
    slow.classList.add("is-live");
    if (reduce) { dialNum.textContent = 60; return; }
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / 2600), e = 1 - Math.pow(1 - p, 3);
      dialNum.textContent = Math.round(60 * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  /* ---------------- unidades ---------------- */
  const units = [
    { n: "Asa Norte", a: "Setor Médico Hospitalar Norte, Edifício das Clínicas, Quadra 2, salas 1001 e 1002", tel: "(61) 3686-3384", q: "Edifício das Clínicas SMHN Quadra 2 Brasília DF" },
    { n: "Sudoeste", a: "SHCSW, CHSW blocos 3/4/5, Edifício Clínico Sudoeste, sala 244", tel: "(61) 3080-1747", q: "Edifício Clínico Sudoeste CHSW Brasília DF" },
    { n: "Águas Claras", a: "Shopping Felicittá, Rua 36 Norte, lote 05, bloco 13, lojas 64 e 65", tel: "(61) 3686-3456", q: "Shopping Felicittá Rua 36 Norte Águas Claras DF" },
  ];
  const pins = $$(".pin"), uTabs = $$(".ucard__tabs button"), ucard = $(".ucard");
  function selectUnit(i) {
    const u = units[i];
    pins.forEach((p, k) => p.classList.toggle("is-on", k === i));
    uTabs.forEach((t, k) => t.setAttribute("aria-selected", k === i));
    $("#uName").textContent = u.n; $("#uAddr").textContent = u.a;
    const tel = $("#uTel"); tel.textContent = u.tel; tel.href = "tel:+55" + u.tel.replace(/\D/g, "");
    $("#uMap").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(u.q);
    $("#uBook").dataset.unitPreset = u.n;
    ucard.classList.remove("is-swap"); void ucard.offsetWidth; ucard.classList.add("is-swap");
  }
  pins.forEach((p, i) => {
    p.addEventListener("click", () => selectUnit(i));
    p.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectUnit(i); } });
  });
  uTabs.forEach((t, i) => t.addEventListener("click", () => selectUnit(i)));

  /* ---------------- final wave ---------------- */
  Wave($("#finalWave"), { chaos: .04, target: .04, amp: .22, lines: 3, freq: .6, speed: .6 });

  /* =========================================================
     FORMULÁRIO
     ========================================================= */
  const sheet = $("#sheet"), form = $("#leadForm"), steps = $$(".step", form);
  const btnNext = $("#btnNext"), btnBack = $("#btnBack"), nav = $("#stepsNav"), done = $("#done");
  const stepLbl = $("#sheetStep"), hint = $("#sheetHint"), err = $("#formErr");
  const scaleRange = $("#scaleRange"), scaleNum = $("#scaleNum"), scaleWord = $("#scaleWord");
  const TOTAL = steps.length;
  let cur = 1, formWave = null, lastFocus = null;
  const hints = [
    "A cada resposta, o sinal fica mais calmo.",
    "Arraste e veja o sinal mudar com você.",
    "Estamos quase lá.",
    "Falta só um passo.",
    "Último passo: é só enviar."
  ];
  const words = ["Sem dor", "Quase nada", "Leve", "Incomoda", "Incomoda bastante", "Atrapalha às vezes", "Atrapalha o dia", "Forte", "Muito forte", "Difícil de suportar", "A pior dor possível"];

  function openForm(trigger) {
    lastFocus = trigger || document.activeElement;
    sheet.hidden = false; document.body.classList.add("is-locked");
    if (!formWave) formWave = Wave($("#formWave"), { chaos: 1, target: 1, amp: .26 });
    else formWave.resize();
    if (!done.hidden) resetForm();
    const pre = trigger?.dataset;
    if (pre?.preset === "crise") check("tempo", "Estou em crise agora");
    if (pre?.unitPreset) check("unidade", pre.unitPreset);
    goTo(cur, true);
    setTimeout(() => (steps[cur - 1].querySelector("input") || btnNext).focus({ preventScroll: true }), 80);
  }
  function closeForm() {
    sheet.hidden = true; document.body.classList.remove("is-locked");
    lastFocus?.focus?.();
  }
  const check = (name, val) => { const r = form.querySelector(`input[name="${name}"][value="${val}"]`); if (r) r.checked = true; };

  $$("[data-open-form]").forEach(b => b.addEventListener("click", () => openForm(b)));
  $$("[data-close-form]").forEach(b => b.addEventListener("click", closeForm));
  document.addEventListener("keydown", e => {
    if (sheet.hidden) return;
    if (e.key === "Escape") closeForm();
    if (e.key === "Tab") { // focus trap
      const f = $$('button:not([disabled]),a[href],input:not([type=radio]),input[type=radio]:checked,[tabindex="0"]', sheet).filter(el => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  function calmFor(step) {
    if (step === 2) return +scaleRange.value / 10;
    return 1 - (step - 1) / (TOTAL - 1) * .82;
  }
  function goTo(n, silent, back) {
    cur = n;
    steps.forEach((s, i) => { s.classList.toggle("is-on", i === n - 1); s.classList.toggle("is-back", !!back); });
    stepLbl.textContent = `Etapa ${n} de ${TOTAL}`;
    hint.textContent = hints[n - 1];
    btnBack.disabled = n === 1;
    btnNext.textContent = n === TOTAL ? "Enviar pelo WhatsApp" : "Continuar";
    err.textContent = "";
    formWave?.set(calmFor(n));
    if (!silent) { const inp = steps[n - 1].querySelector("input:checked, input"); inp?.focus({ preventScroll: true }); }
  }
  function valid(n) {
    const s = steps[n - 1];
    const radios = $$("input[type=radio]", s);
    if (radios.length && !radios.some(r => r.checked)) { flash(s); return false; }
    if (n === TOTAL) {
      const nome = $("#fNome"), wa = $("#fWhats");
      nome.classList.remove("is-bad"); wa.classList.remove("is-bad");
      if (nome.value.trim().length < 2) { err.textContent = "Escreva seu nome para a equipe saber com quem vai falar."; nome.classList.add("is-bad"); nome.focus(); return false; }
      if (wa.value.replace(/\D/g, "").length < 10) { err.textContent = "Informe um WhatsApp com DDD, por exemplo (61) 99999-0000."; wa.classList.add("is-bad"); wa.focus(); return false; }
    }
    return true;
  }
  function flash(s) {
    const box = s.querySelector(".zones, .time, .places");
    box?.animate([{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }], { duration: 320 });
    hint.textContent = "Escolha uma opção para continuar.";
  }
  btnNext.addEventListener("click", () => {
    if (!valid(cur)) return;
    if (cur < TOTAL) goTo(cur + 1); else submit();
  });
  btnBack.addEventListener("click", () => cur > 1 && goTo(cur - 1, false, true));
  // avança sozinho ao escolher uma opção
  form.addEventListener("change", e => {
    if (e.target.type === "radio") {
      formWave?.set(calmFor(cur) - .08);
      setTimeout(() => { if (steps[cur - 1].contains(e.target) && cur < TOTAL) goTo(cur + 1); }, 420);
    }
  });
  form.addEventListener("submit", e => { e.preventDefault(); btnNext.click(); });

  function setScale(v) {
    scaleNum.textContent = v;
    scaleWord.textContent = words[v];
    const col = sigColor(v);
    scaleNum.style.setProperty("--sig", col);
    scaleRange.style.setProperty("--sig", col);
    if (cur === 2) formWave?.set(v / 10);
  }
  scaleRange.addEventListener("input", e => setScale(+e.target.value));
  setScale(+scaleRange.value);

  // máscara de telefone
  $("#fWhats").addEventListener("input", e => {
    let d = e.target.value.replace(/\D/g, "").slice(0, 11);
    let out = d;
    if (d.length > 2) out = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) out = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    e.target.value = out;
  });

  function buildLink() {
    const fd = new FormData(form);
    const msg = [
      "Olá! Vim pelo site da Clínica Modula Dor e gostaria de agendar uma consulta.",
      "",
      `*Nome:* ${fd.get("nome").trim()}`,
      `*WhatsApp:* ${fd.get("whats")}`,
      `*Onde dói:* ${fd.get("dor")}`,
      `*Intensidade:* ${fd.get("intensidade")}/10 (${words[+fd.get("intensidade")]})`,
      `*Há quanto tempo:* ${fd.get("tempo")}`,
      `*Unidade preferida:* ${fd.get("unidade")}`
    ].join("\n");
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  }
  function submit() {
    const link = buildLink();
    window.open(link, "_blank", "noopener");
    steps.forEach(s => s.classList.remove("is-on"));
    nav.hidden = true; done.hidden = false;
    $("#doneWhats").href = link;
    const first = new FormData(form).get("nome").trim().split(" ")[0];
    $("#doneTitle").textContent = `Tudo certo, ${first}!`;
    stepLbl.textContent = "Resumo enviado";
    hint.textContent = "Sinal estável. Agora é com a nossa equipe.";
    formWave?.set(0);
    setTimeout(() => $("#doneWhats").focus({ preventScroll: true }), 60);
  }
  function resetForm() {
    form.reset();
    done.hidden = true; nav.hidden = false;
    $$(".is-bad", form).forEach(i => i.classList.remove("is-bad"));
    setScale(+scaleRange.value);
    goTo(1);
  }
  $("#doneRedo").addEventListener("click", resetForm);
})();
