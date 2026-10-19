import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  mode: z.enum(["names", "bios"]),
  a: z.string().min(1).max(200),
  b: z.string().min(1).max(200),
});

export const generate = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { streamText, Output } = await import("ai");
    const { createOpenAI } = await import("@ai-sdk/openai");
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("Chave de IA não configurada.");

    const openai = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    });

    const schema =
      data.mode === "names"
        ? z.object({
            items: z.array(z.object({ name: z.string(), handle: z.string(), reason: z.string() })),
          })
        : z.object({ items: z.array(z.object({ bio: z.string() })) });

    const prompt =
      data.mode === "names"
        ? `Gere exatamente 10 nomes criativos e originais em português para uma empresa/marca do nicho "${data.a}" com estilo "${data.b}". Para cada um, sugira um @ do Instagram (minúsculo, sem espaços, começando com @) e uma explicação curta (máx. 12 palavras).`
        : `Gere exatamente 5 bios de Instagram em português para "${data.a}" com objetivo "${data.b}". Cada bio deve ter até 150 caracteres, usar emojis, quebras de linha (\\n) e terminar com uma chamada para ação (CTA) clara.`;

    const result = streamText({
      model: openai.responses("openai/gpt-6-astra"),
      prompt,
      experimental_output: Output.object({ schema }),
      providerOptions: {
        openai: {
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          store: false,
          include: ["reasoning.encrypted_content"],
        },
      },
    });
    const text = await result.text;
    const parsed = schema.parse(JSON.parse(text));
    return parsed as { items: Array<Record<string, string>> };
  });
