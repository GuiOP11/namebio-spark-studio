import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  mode: z.enum(["names", "bios"]),
  a: z.string().min(1).max(200),
  b: z.string().min(1).max(200),
});

export const generate = createServerFn({ method: "POST" })
  .validator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { streamText, Output } = await import("ai");
    const { createGoogleGenerativeAI } = await import("@ai-sdk/google");
    const apiKey = process.env["GEMINI_API_KEY"];
    if (!apiKey) throw new Error("A chave do Gemini não está configurada.");

    const google = createGoogleGenerativeAI({ apiKey });

    const schema = z.object({
      items: z.array(z.object({ name: z.string(), handle: z.string(), reason: z.string(), bio: z.string() })),
    });

    const prompt =
      data.mode === "names"
        ? `Gere exatamente 10 nomes criativos e originais em português para uma empresa/marca do nicho "${data.a}" com estilo "${data.b}". Para cada um, sugira um @ do Instagram (minúsculo, sem espaços, começando com @) e uma explicação curta (máx. 12 palavras) em "reason". Deixe "bio" vazio.`
        : `Gere exatamente 5 bios de Instagram em português para "${data.a}" com objetivo "${data.b}". Cada bio deve ter até 150 caracteres, usar emojis, quebras de linha (\\n) e terminar com uma chamada para ação (CTA) clara. Coloque o texto em "bio" e deixe name, handle e reason vazios.`;

    const { NoObjectGeneratedError } = await import("ai");
    // Google's free tier sometimes returns "high demand" (503), even mid-answer.
    // Try the recommended model, then a backup model, with a short pause between.
    const models = ["gemini-3.8-flash", "gemini-flash-latest"] as const;
    let lastMsg = "";
    for (let i = 0; i < models.length; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 1500));
      let streamErr = "";
      try {
        const result = streamText({
          model: google(models[i]!),
          prompt,
          output: Output.object({ schema }),
          maxRetries: 0,
          providerOptions: { google: { thinkingConfig: { thinkingLevel: "low" } } },
          onError: ({ error }) => {
            streamErr = error instanceof Error ? error.message : String(error);
          },
        });
        const out = await result.output;
        return schema.parse(out);
      } catch (err) {
        if (!streamErr && NoObjectGeneratedError.isInstance(err) && err.text) {
          const raw = err.text;
          try {
            const items = (JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)).items ??
              []) as Array<Record<string, unknown>>;
            if (items.length) {
              return {
                items: items.map((it) => ({
                  name: String(it["name"] ?? ""),
                  handle: String(it["handle"] ?? ""),
                  reason: String(it["reason"] ?? ""),
                  bio: String(it["bio"] ?? ""),
                })),
              };
            }
          } catch {
            /* fall through */
          }
        }
        lastMsg = streamErr || (err instanceof Error ? err.message : String(err));
        console.error(`Gemini error (${models[i]}):`, lastMsg);
        if (/API key|API_KEY|PERMISSION_DENIED|401|403/i.test(lastMsg)) {
          throw new Error("A chave do Gemini foi recusada pelo Google. Confira se ela está ativa.");
        }
        if (/429|quota|RESOURCE_EXHAUSTED/i.test(lastMsg)) {
          throw new Error("Limite gratuito do Gemini atingido. Tente de novo em alguns minutos.");
        }
      }
    }
    if (/503|high demand|UNAVAILABLE|overloaded/i.test(lastMsg)) {
      throw new Error("O Gemini está sobrecarregado agora. Tente de novo em instantes.");
    }
    throw new Error("Não foi possível gerar agora. Tente novamente.");
  });
