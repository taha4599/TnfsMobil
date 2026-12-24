// Veri katmanı. Gerçek sunucuya geçerken yalnızca bu dosyadaki fonksiyonlar değişir (ör. fetch).
const api = (() => {
  let user = null;
  const copy = v => structuredClone(v);
  return {
    async getServer() { return copy(MOCK.server); },
    async getClassic() { return MOCK.classic; },
    async getUser() { return user && copy(user); },
    async login() { user = MOCK.user; return copy(user); },
    async logout() { user = null; },
    async getFiles() { if (!user) throw new Error("Giriş gerekli"); return copy(MOCK.files); },
    async getReport() {
      const f = await this.getFiles();
      return { "Dosya sayısı": f.length, "Toplam boyut (KB)": f.reduce((t, x) => t + x.kb, 0), "Toplam indirme": f.reduce((t, x) => t + x.downloads, 0) };
    },
    async uploadFile(file) {
      if (!user) throw new Error("Giriş gerekli");
      const ext = file.name.split(".").pop().toLowerCase();
      if (!["tap", "tzx"].includes(ext)) throw new Error("Yalnızca .tap ve .tzx yüklenebilir");
      MOCK.files.push({ id: Date.now(), name: file.name.replace(/\.[^.]+$/, ""), type: "Oyun", ext, kb: Math.max(1, Math.round(file.size / 1024)), date: new Date().toISOString().slice(0, 10), downloads: 0 });
    },
    async downloadFile(id) {
      const f = MOCK.files.find(x => x.id === id); f.downloads++;
      return { filename: f.name + "." + f.ext, blob: new Blob(["Örnek dosya"]) };
    }
  };
})();
