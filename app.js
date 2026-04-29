/* app.js */
const cfg = window.COACH_CFG;

/* ---------- helpers ---------- */
function esc(s){
  return String(s ?? "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

function splitPipe(s){
  return s ? String(s).split("|").map(x=>x.trim()).filter(Boolean) : [];
}

function linesHTML(s, bullet=false){
  const parts = splitPipe(s);
  if(!parts.length) return "";
  return parts.map(x => bullet ? `• ${esc(x)}` : esc(x)).join("<br>");
}

function truthy(v){
  const s = String(v ?? "").trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes" || s === "да";
}

async function getText(u){
  const r = await fetch(u, { cache: "no-store" });
  if(!r.ok) throw new Error(`HTTP ${r.status} for ${u}`);
  return r.text();
}

function parseCSV(t){
  t = t.replace(/\r\n/g,"\n").replace(/\r/g,"\n");
  const rows = [];
  let row = [], cur = "", q = false;
  for(let i=0;i<t.length;i++){
    const c=t[i], n=t[i+1];
    if(q){
      if(c === '"' && n === '"'){ cur+='"'; i++; }
      else if(c === '"'){ q=false; }
      else cur += c;
    }else{
      if(c === '"') q=true;
      else if(c === ","){ row.push(cur); cur=""; }
      else if(c === "\n"){ row.push(cur); rows.push(row); row=[]; cur=""; }
      else cur += c;
    }
  }
  row.push(cur); rows.push(row);
  while(rows.length && rows[rows.length-1].every(x=>String(x).trim()==="")) rows.pop();
  if(!rows.length) return [];
  const h = rows[0].map(x=>String(x).trim());
  return rows.slice(1).map(r => Object.fromEntries(h.map((k,i)=>[k, r[i] ?? ""])));
}

/* ---------- link normalizers ---------- */
function normalizeTg(v){
  const s = String(v ?? "").trim();
  if(!s) return "";
  if(/^https?:\/\//i.test(s)) return s;
  const u = s.replace(/^@/,"");
  return `https://t.me/${u}`;
}
function normalizeWa(v){
  const s = String(v ?? "").trim();
  if(!s) return "";
  if(/^https?:\/\//i.test(s)) return s;
  const digits = s.replace(/[^\d]/g,"");
  return digits ? `https://wa.me/${digits}` : "";
}
function normalizeInst(v){
  const s = String(v ?? "").trim();
  if(!s) return "";
  if(/^https?:\/\//i.test(s)) return s;
  const u = s.replace(/^@/,"");
  return `https://instagram.com/${u}`;
}

function setCTAs(el,{tg,wa,inst}){
  if(!el) return;
  const tgUrl = normalizeTg(tg);
  const waUrl = normalizeWa(wa);
  const instUrl = normalizeInst(inst);
  el.innerHTML = [
    tgUrl ? `<a class="btn btn--primary" target="_blank" rel="noopener" href="${esc(tgUrl)}">Telegram</a>` : "",
    waUrl ? `<a class="btn btn--muted" target="_blank" rel="noopener" href="${esc(waUrl)}">WhatsApp</a>` : "",
    instUrl ? `<a class="btn btn--ghost" target="_blank" rel="noopener" href="${esc(instUrl)}">Instagram</a>` : ""
  ].join("");
}

/* ---------- render blocks ---------- */
function achBlock(a){
  const facts=[a.discipline,a.duration,a.federation,a.competition,a.date]
    .filter(Boolean)
    .map(x=>`<span class="pill">${esc(x)}</span>`)
    .join("");

  const photos = splitPipe(a.extra_photos_urls)
    .map(u=>`<a target="_blank" rel="noopener" href="${esc(u)}"><img class="gimg" loading="lazy" src="${esc(u)}"></a>`)
    .join("");

  const proofs = [
    a.proof_protocol_url && `<a class="btn btn--muted" target="_blank" rel="noopener" href="${esc(a.proof_protocol_url)}">Протокол</a>`,
    a.proof_protocol_screenshot_url && `<a class="btn btn--muted" target="_blank" rel="noopener" href="${esc(a.proof_protocol_screenshot_url)}">Скрин</a>`,
    a.proof_certificate_photo_url && `<a class="btn btn--muted" target="_blank" rel="noopener" href="${esc(a.proof_certificate_photo_url)}">Грамота</a>`
  ].filter(Boolean).join("");

  return `
  <div class="ach">
    <div class="ach__title">${linesHTML(a.achievement_title)}</div>
    ${facts ? `
      <div class="ach__label">Параметры выступления</div>
      <div class="ach__facts">${facts}</div>
      ` : ""}
    <div class="ach__kv">
      <div class="kv"><div class="kv__k">До тренировок</div><div class="kv__v">${esc(a.start_metrics||"")}</div></div>
      <div class="kv"><div class="kv__k">Итог после тренировок</div><div class="kv__v">${esc(a.final_metrics||"")}</div></div>
    </div>
    ${a.story ? `<div class="ach__story">${esc(a.story)}</div>` : ""}
    ${photos ? `<div class="gallery">${photos}</div>` : ""}
    ${proofs ? `<div class="proofs">${proofs}</div>` : ""}
  </div>`;
}

function card(ath, achs){
  return `
  <article class="card">
    <div class="card__head">
      <div class="card__name">${esc(ath.name)}</div>
      <div class="card__meta"><span>${esc(ath.city)}</span></div>
      <div class="card__summary">${linesHTML(ath.summary, true)}</div>
    </div>
    <div class="photos">
      ${
        ath.before_photo_url
          ? `<img class="photo" loading="lazy" src="${esc(ath.before_photo_url)}" alt="Фото до" style="filter:grayscale(100%);">`
          : `<div class="photo photo--placeholder"><span>Фото до</span></div>`
      }
      ${
        ath.after_photo_url
          ? `<img class="photo" loading="lazy" src="${esc(ath.after_photo_url)}" alt="Фото после" style="filter:grayscale(100%);">`
          : `<div class="photo photo--placeholder"><span>Фото после</span></div>`
      }
    </div>
    <div class="card__actions">
      <button class="btn btn--primary toggle">Подробнее ↓</button>
    </div>
    <div class="expand">
      ${achs.map(achBlock).join("")}
      <div style="margin-top:12px"><button class="btn btn--ghost toggle">Свернуть ↑</button></div>
    </div>
  </article>`;
}

function bind(grid){
  grid.addEventListener("click", e=>{

    // 1) Открытие фото в модалке (работает по клику на изображение)
    const img = e.target.closest("img.photo");
    if(img){
      const modal = document.getElementById("photoModal");
      if(!modal) return;
      const modalImg = modal.querySelector(".photo-modal__img");
      modalImg.src = img.src;              // в модалке будет цвет, т.к. фильтра там нет
      modal.classList.add("active");
      return; // важно: чтобы клик по фото не раскрывал/не сворачивал карточку
    }

    // 2) Переключатель "Подробнее"
    const b = e.target.closest(".toggle"); if(!b) return;
    const c = e.target.closest(".card"); if(!c) return;

    if(cfg.ui.onlyOneOpen) grid.querySelectorAll(".card.open").forEach(x=>x!==c && x.classList.remove("open"));
    const o = !c.classList.contains("open");
    c.classList.toggle("open", o);

    if(o && cfg.ui.scrollToCardOnOpen){
      const h = document.querySelector(".header")?.getBoundingClientRect().height || 0;
      const expand = c.querySelector(".expand");
      const target = expand || c;
      const y = window.scrollY + target.getBoundingClientRect().top - h - 10;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  });
}

// Закрытие модалки
document.addEventListener("click", e=>{
  const modal = document.getElementById("photoModal");
  if(!modal) return;

  // Клик по фону
  if(e.target.classList.contains("photo-modal__overlay")){
    modal.classList.remove("active");
  }

  // Клик по самому фото
  if(e.target.classList.contains("photo-modal__img")){
    modal.classList.remove("active");
  }
});

/* ---------- boot ---------- */
(async function(){
  try{
    const coachMore = document.getElementById("coachMore");
    const coachToggle = document.getElementById("coachToggle");
    const coachGallery = document.getElementById("coachGallery");
    const coachProofs = document.getElementById("coachProofs");

    if(coachMore) coachMore.style.display = "none";
    coachToggle?.addEventListener("click", () => {
      if(!coachMore) return;
      const open = coachMore.style.display === "none";
      coachMore.style.display = open ? "block" : "none";
      coachToggle.textContent = open ? "Скрыть" : "Подробнее";
      if(open){
        const h = document.querySelector(".header")?.getBoundingClientRect().height || 0;
        const y = window.scrollY + coachMore.getBoundingClientRect().top - h - 10;
        window.scrollTo({ top: y, behavior: "smooth" });
      }
    });

    const wantsCoachProofs = Boolean(cfg?.csv?.coach_proofs);

    const [coachCsv, athletesCsv, achCsv, proofsCsv] = await Promise.all([
      getText(cfg.csv.coach),
      getText(cfg.csv.athletes),
      getText(cfg.csv.achievements),
      wantsCoachProofs ? getText(cfg.csv.coach_proofs) : Promise.resolve("id,type,title,url,thumb_url,priority,publish_allowed\n")
    ]);

    const coach = parseCSV(coachCsv)[0] || {};

    // coach photo
    const coachPhotoWrap = document.getElementById("coachPhoto");
    if(coachPhotoWrap){
      const url = String(coach.coach_photo_url || "").trim();
      coachPhotoWrap.innerHTML = url
        ? `<img class="hero__img" loading="lazy" src="${esc(url)}" alt="${esc(coach.coach_name || "Тренер")}">`
        : "";
    }

    // coach header/text
    document.getElementById("brandName").textContent = coach.coach_name || "Тренер";
    document.getElementById("coachName").textContent = coach.coach_name || "Тренер";

    const spec = splitPipe(coach.specialties).map(esc).join(" • ");
    const reg  = linesHTML(coach.regalia, true);
    document.getElementById("coachSubtitle").innerHTML = [spec, reg].filter(Boolean).join("<br><br>");

    const msmk = String(coach.students_msmk_count || "").trim();
    const ms   = String(coach.students_ms_count   || "").trim();

    document.getElementById("coachStats").innerHTML = (msmk || ms) ? `
      <div class="coach-kpi">
        <div class="coach-kpi__title">На данный момент среди учеников:</div>
        <div class="coach-kpi__row">
          ${msmk ? `<div class="coach-kpi__item"><div class="coach-kpi__num">${esc(msmk)}</div><div class="coach-kpi__lbl">МСМК</div></div>` : ""}
          ${ms   ? `<div class="coach-kpi__item"><div class="coach-kpi__num">${esc(ms)}</div><div class="coach-kpi__lbl">Мастер спорта</div></div>` : ""}
        </div>
      </div>
    ` : "";

    document.getElementById("coachFormats").innerHTML =
      coach.formats ? `<span class="muted">Формат:</span> ${esc(coach.formats)}` : "";

    setCTAs(document.getElementById("heroCtas"),   { tg: coach.contacts_tg,  wa: coach.contacts_wa,  inst: coach.contacts_inst });
    setCTAs(document.getElementById("headerCtas"), { tg: coach.contacts_tg,  wa: coach.contacts_wa,  inst: coach.contacts_inst });

    // coach proofs
    const proofs = parseCSV(proofsCsv)
      .filter(x => truthy(x.publish_allowed))
      .sort((x,y)=>(+x.priority||9999)-(+y.priority||9999));

    if(coachGallery){
      coachGallery.innerHTML = proofs
        .filter(x => String(x.type||"").trim().toLowerCase() === "photo")
        .map(x => `
          <a href="${esc(x.url)}" target="_blank" rel="noopener">
            <img class="gimg" loading="lazy" src="${esc(x.thumb_url || x.url)}" alt="">
          </a>
        `).join("");
    }

    if(coachProofs){
      coachProofs.innerHTML = proofs
        .filter(x => String(x.type||"").trim().toLowerCase() !== "photo")
        .map(x => `
          <a class="btn btn--muted" href="${esc(x.url)}" target="_blank" rel="noopener">
            ${esc(x.title || "Документ")}
          </a>
        `).join("");
    }

    // athletes + achievements
    const athletes = parseCSV(athletesCsv)
      .filter(x => truthy(x.publish_allowed))
      .sort((x,y)=>(+x.priority||9999)-(+y.priority||9999));

    const achs = parseCSV(achCsv)
      .sort((x,y)=>(+x.priority||9999)-(+y.priority||9999));

    const byId = new Map();
    achs.forEach(x=>{
      const k = x.athlete_id; if(!k) return;
      (byId.get(k) || byId.set(k,[]).get(k)).push(x);
    });

    const grid = document.getElementById("athletesGrid");
    if(grid){
      const VISIBLE = 4;

      // рендерим карточки; всё, что после 4 — скрываем классом
      grid.innerHTML = athletes.map((x, i) => {
        const html = card(x, byId.get(x.athlete_id)||[]);
        // заменяем только первый <article class="card"> в шаблоне card()
        return html.replace('<article class="card">', `<article class="card${i >= VISIBLE ? ' is-hidden' : ''}">`);
      }).join("");

      // добавляем кнопку, если кейсов больше 4
      let btn = document.getElementById("moreCasesBtn");

      if(athletes.length > VISIBLE){
        if(!btn){
          btn = document.createElement("button");
          btn.id = "moreCasesBtn";
          btn.className = "btn btn--ghost";
          btn.type = "button";
          grid.insertAdjacentElement("afterend", btn);
        }

        // важно: не addEventListener, чтобы не плодить обработчики при повторном рендере
        btn.textContent = "Показать ещё кейсы";
        btn.onclick = () => {
          const hidden = grid.querySelectorAll(".card.is-hidden");
          const isCollapsed = hidden.length > 0;

          if(isCollapsed){
            // раскрыть
            hidden.forEach(el => el.classList.remove("is-hidden"));
            btn.textContent = "Свернуть";
          } else {
            // свернуть обратно до 4
            const cards = grid.querySelectorAll(".card");
            cards.forEach((el, idx) => {
              if(idx >= VISIBLE) el.classList.add("is-hidden");
            });
            btn.textContent = "Показать ещё кейсы";
            document.getElementById("cases")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        };
      } else {
        // если кейсов 4 или меньше — кнопку убираем, если вдруг осталась
        if(btn) btn.remove();
      }

  bind(grid);
}


  }catch(e){
    console.error(e);
    const el = document.getElementById("coachName");
    if(el) el.textContent = "Ошибка загрузки данных";
  }
})();
