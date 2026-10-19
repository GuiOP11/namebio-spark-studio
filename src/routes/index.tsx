import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { generate } from "@/lib/generate.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NameBio AI — Nomes de marcas e bios com IA" },
      { name: "description", content: "Gere nomes criativos para empresas e bios para Instagram com emojis e CTA em segundos." },
      { property: "og:title", content: "NameBio AI — Nomes e Bios com IA" },
      { property: "og:description", content: "10 nomes de marca com @ e 5 bios prontas para redes sociais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function AdSlot() {
  return (
    <div className="ad-slot" aria-label="Espaço de Anúncio">
      Espaço de Anúncio
    </div>
  );
}

function Index() {
  const [tab, setTab] = useState<"names" | "bios">("names");
  const [dark, setDark] = useState(false);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [items, setItems] = useState<Array<{ name: string; handle: string; reason: string; bio: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const run = useServerFn(generate);

  useEffect(() => {
    setDark(window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const switchTab = (t: "names" | "bios") => {
    setTab(t); setA(""); setB(""); setItems([]); setError("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!a.trim() || !b.trim()) return;
    setLoading(true); setError(""); setItems([]);
    try {
      const r = await run({ data: { mode: tab, a, b } });
      setItems(r.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo deu errado. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const copy = (txt: string, i: number) => {
    navigator.clipboard.writeText(txt);
    setCopied(i);
    setTimeout(() => setCopied(null), 1500);
  };

  const isNames = tab === "names";
  const objetivos = ["Vender mais", "Atrair seguidores", "Contato rápido"];
  const estilos = ["Moderno", "Elegante", "Engraçado"];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-14">
        <header className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold tracking-tight">
            NameBio<span className="text-primary"> AI</span>
          </h1>
          <button onClick={() => setDark(!dark)} className="chip" aria-label="Alternar tema">
            {dark ? "☀️ Claro" : "🌙 Escuro"}
          </button>
        </header>
        <p className="mt-3 text-muted-foreground">
          Nomes de marca e bios para redes sociais, gerados por IA em segundos.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {(["names", "bios"] as const).map((t) => (
            <button key={t} onClick={() => switchTab(t)} className={tab === t ? "tab tab-active" : "tab"}>
              {t === "names" ? "Nomes para Marcas" : "Bios para Redes"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-medium">{isNames ? "Nicho / ramo" : "Profissão / negócio"}</span>
            <input className="field" value={a} onChange={(e) => setA(e.target.value)}
              placeholder={isNames ? "Ex: Estética, Hamburgueria, Roupas" : "Ex: Nutricionista, Loja de doces"} maxLength={200} />
          </label>

          <AdSlot />

          <label className="block">
            <span className="text-sm font-medium">{isNames ? "Estilo desejado" : "Objetivo"}</span>
            <input className="field" value={b} onChange={(e) => setB(e.target.value)}
              placeholder={isNames ? "Ex: Moderno, Elegante, Engraçado" : "Ex: Vender mais"} maxLength={200} />
            <div className="mt-2 flex flex-wrap gap-2">
              {(isNames ? estilos : objetivos).map((s) => (
                <button type="button" key={s} onClick={() => setB(s)} className={b === s ? "chip chip-active" : "chip"}>{s}</button>
              ))}
            </div>
          </label>

          <button type="submit" disabled={loading || !a.trim() || !b.trim()} className="cta">
            {loading ? "Gerando…" : isNames ? "Gerar 10 nomes ✨" : "Gerar 5 bios ✨"}
          </button>
        </form>

        {error && <p className="mt-6 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

        {items.length > 0 && (
          <section className="mt-8 space-y-3">
            {items.map((it, i) => {
              const txt = isNames ? `${it.name} — ${it.handle}` : it.bio;
              return (
                <div key={i}>
                  {i === Math.floor(items.length / 2) && <div className="mb-3"><AdSlot /></div>}
                  <div className="card-result">
                    <div className="min-w-0 flex-1">
                      {isNames ? (
                        <>
                          <p className="font-display text-lg font-semibold">{it.name}</p>
                          <p className="text-sm text-primary">{it.handle}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{it.reason}</p>
                        </>
                      ) : (
                        <p className="whitespace-pre-line text-sm leading-relaxed">{it.bio}</p>
                      )}
                    </div>
                    <button onClick={() => copy(txt, i)} className="chip shrink-0">
                      {copied === i ? "Copiado!" : "Copiar"}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
