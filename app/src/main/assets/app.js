const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const say = t => { $("#status").textContent = t; };
const filter = { q: "", type: "Tümü", sort: "date" };
const login = async () => { await api.login(); say("Örnek hesapla giriş yapıldı."); render(); };

async function serverPage() {
  const s = await api.getServer(), user = await api.getUser();
  const card = (i, title, text, label, onclick) => el("article", { className: "card c" + i }, el("b", { textContent: title }), el("span", { textContent: text }), el("button", { className: "dark", textContent: label, onclick }));
  const help = el("p", { hidden: true, textContent: `İnternet bağlantınızı ve UDP ${s.port} portunun açık olduğunu kontrol edin.` });
  return [el("h1", { textContent: "Sunucuya bağlanın" }),
    el("p", { textContent: "Durum: " + (s.online ? "Çevrimiçi" : "Çevrimdışı") + " (örnek veri)" }),
    el("div", { className: "grid" },
      card(0, "1. Adresi alın", `${s.host}, UDP ${s.port}`, "Adresi kopyala", () => (window.Android ? Promise.resolve(Android.copy(s.host)) : navigator.clipboard.writeText(s.host)).then(() => say("Adres kopyalandı.")).catch(() => say("Kopyalanamadı. Adres: " + s.host))),
      card(1, "2. Spectrum’da bağlanın", "TNFS istemcisine adresi girin.", "Rehberi aç", () => { help.hidden = false; help.textContent = `TNFS istemcinizi açın, sunucu olarak ${s.host} yazın ve bağlanın.`; }),
      card(2, "3. Kasayı açın", "ZX Vault için giriş gerekir.", user ? "Kasaya git" : "Giriş yap", async () => { if (!user) await login(); location.hash = "vault"; })),
    el("button", { textContent: "Sorun giderme", onclick: () => { help.hidden = !help.hidden; } }), help];
}

async function vaultPage() {
  const title = el("h1", { textContent: "ZX Vault" });
  if (!await api.getUser()) return [title, el("p", { textContent: "Dosyaları görmek için giriş yapın." }), el("button", { className: "dark", textContent: "Google ile giriş yap", onclick: login })];
  const files = await api.getFiles();
  const grid = el("div", { className: "grid" }), count = el("p");
  const draw = () => {
    const list = files.filter(f => (filter.type === "Tümü" || f.type === filter.type) && f.name.toLocaleLowerCase("tr").includes(filter.q.toLocaleLowerCase("tr")))
      .sort((a, b) => filter.sort === "date" ? b.date.localeCompare(a.date) : a.name.localeCompare(b.name, "tr"));
    grid.replaceChildren(...list.map(f => el("article", { className: "card c" + (f.id % 4) },
      el("span", { textContent: `${f.type}, .${f.ext}` }), el("b", { textContent: f.name }), el("span", { textContent: `${f.kb} KB, ${f.date}` }),
      el("button", { className: "dark", textContent: "İndir", onclick: async () => {
        const d = await api.downloadFile(f.id);
        await render(); say(d.filename + " indirme simüle edildi.");
      } }))));
    count.textContent = list.length ? `${list.length} dosya gösteriliyor.` : "Aramaya uyan dosya yok.";
  };
  const types = el("div", { className: "bar" }, ...["Tümü", "Oyun", "Demo", "Araç"].map(t => el("button", { textContent: t, ariaPressed: String(filter.type === t), onclick: e => {
    filter.type = t; [...types.querySelectorAll("button")].forEach(b => b.ariaPressed = String(b === e.target)); draw(); } })));
  const sort = el("select", { className: "right", ariaLabel: "Sırala", onchange: e => { filter.sort = e.target.value; draw(); } }, new Option("En yeni", "date"), new Option("Ada göre", "name"));
  sort.value = filter.sort; types.append(sort);
  const search = el("input", { placeholder: "Arşivde ara", ariaLabel: "Arşivde ara", value: filter.q, oninput: e => { filter.q = e.target.value; draw(); } });
  const upload = el("input", { type: "file", accept: ".tap,.tzx", onchange: async e => {
    try { await api.uploadFile(e.target.files[0]); await render(); say("Dosya yüklendi (simülasyon)."); } catch (err) { say(err.message); } } });
  draw();
  return [title, el("div", { className: "bar" }, search, el("label", {}, "Dosya yükle: ", upload)), el("p"), types, grid, count];
}

async function reportPage() {
  const title = el("h1", { textContent: "Rapor" }), user = await api.getUser();
  if (!user) return [title, el("p", { textContent: "Raporu görmek için giriş yapın." })];
  const cards = Object.entries(await api.getReport()).map(([k, v], i) => el("article", { className: "card c" + i }, el("b", { textContent: String(v) }), el("span", { textContent: k })));
  return [title, el("div", { className: "grid" }, ...cards), el("p", { textContent: user.name + ", " + user.email })];
}

async function render() {
  const page = ["#vault", "#rapor"].includes(location.hash) ? location.hash : "#server", user = await api.getUser();
  $("#app").replaceChildren(...await (page === "#vault" ? vaultPage() : page === "#rapor" ? reportPage() : serverPage()));
  document.querySelectorAll("nav a").forEach(a => a.toggleAttribute("aria-current", a.hash === page));
  $("#user").textContent = user ? user.name : "";
  $("#auth").textContent = user ? "Çıkış yap" : "Google ile giriş yap";
  $("#auth").onclick = user ? async () => { await api.logout(); say("Çıkış yapıldı."); render(); } : login;
  $("#classic").textContent = await api.getClassic();
}
addEventListener("hashchange", () => { say(""); render(); });
render();
