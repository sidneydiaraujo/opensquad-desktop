// Leitor do JSON que o Claude Code entrega a linha de status (statusLine) de cada agente
// (T17.1, D24). Formato visto no claude.exe 2.1.304 (T17.0). Fica so com modelo, esforco,
// contexto e limites de uso; o resto (caminhos, sessao, custo) e descartado e nunca registrado.
// Funcoes puras, sem Electron.
import { z } from "zod";
import type { Esforco, Limite, PainelAgente } from "../../shared/model";

export const MAIOR_JSON = 64 * 1024;
const ESFORCOS = [
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const satisfies readonly Esforco[];

const Numero = z.number().finite();
const LimiteBruto = z.object({
  used_percentage: Numero,
  resets_at: Numero.nullish(),
});

// Cada campo que falta ou vem estranho vira null sozinho, sem derrubar os outros; campo novo do
// Claude e ignorado (z.object descarta o que nao conhece).
const Bruto = z.object({
  model: z
    .object({
      id: z.string().min(1).max(200),
      display_name: z.string().max(200).optional(),
    })
    .nullish()
    .catch(null),
  effort: z
    .object({ level: z.enum(ESFORCOS) })
    .nullish()
    .catch(null),
  context_window: z
    .object({
      used_percentage: Numero,
      context_window_size: Numero.positive(),
      current_usage: z
        .object({
          input_tokens: Numero.optional(),
          cache_creation_input_tokens: Numero.optional(),
          cache_read_input_tokens: Numero.optional(),
        })
        .nullish()
        .catch(null),
    })
    .nullish()
    .catch(null),
  rate_limits: z
    .object({
      five_hour: LimiteBruto.nullish().catch(null),
      seven_day: LimiteBruto.nullish().catch(null),
    })
    .nullish()
    .catch(null),
});

const porcento = (n: number): number => Math.min(100, Math.max(0, n));

/** `resets_at` vem em segundos (T17.0); se um dia vier em ms, fica como esta. */
const emMs = (instante: number): number =>
  instante < 1e11 ? instante * 1000 : instante;

function limite(
  bruto: z.infer<typeof LimiteBruto> | null | undefined,
): Limite | null {
  if (!bruto) return null;
  return {
    usado: porcento(bruto.used_percentage),
    zeraEm: bruto.resets_at == null ? null : emMs(bruto.resets_at),
  };
}

/** Abaixo disto o % inteiro erra demais para estimar a janela (5% pode ser 4,5 ou 5,4). */
const MENOR_PCT_PARA_JANELA = 10;
/** Janela menor que isto e dado estranho, nao configuracao. */
const MENOR_JANELA = 50_000;

/** O que a ultima chamada mandou ao modelo (entrada + cache lido + cache criado); 0 sem dado. */
function tokensDe(contexto: z.infer<typeof Bruto>["context_window"]): number {
  const uso = contexto?.current_usage;
  if (!uso) return 0;
  return (
    (uso.input_tokens ?? 0) +
    (uso.cache_creation_input_tokens ?? 0) +
    (uso.cache_read_input_tokens ?? 0)
  );
}

/**
 * A janela de verdade. Com CLAUDE_CODE_AUTO_COMPACT_WINDOW (ex.: 160 mil), o `used_percentage` e sobre
 * essa janela, mas `context_window_size` segue o do modelo (1 milhao): % x tamanho dava 530 mil com 84 mil
 * usados (visto em 05/12). Os tokens da ultima chamada / % = a janela, arredondada a 10 mil; fora de
 * 50 mil a 90% do tamanho do modelo, fica o tamanho.
 */
function janelaDe(contexto: z.infer<typeof Bruto>["context_window"]): number {
  if (!contexto) return 0;
  const { used_percentage: pct, context_window_size: tamanho } = contexto;
  if (pct < MENOR_PCT_PARA_JANELA) return tamanho;
  const tokens = tokensDe(contexto);
  if (tokens <= 0) return tamanho;
  const estimada = (tokens * 100) / pct;
  // fora do plausivel (uso parcial, dado estranho) ou perto do tamanho do modelo: fica o tamanho
  if (estimada < MENOR_JANELA || estimada >= tamanho * 0.9) return tamanho;
  return Math.round(estimada / 10_000) * 10_000;
}

/** Texto -> objeto JSON; null se nao for JSON, nao for objeto ou passar de 64 KB. */
function objetoDe(json: string): object | null {
  if (json.length > MAIOR_JSON) return null;
  try {
    const dado: unknown = JSON.parse(json);
    return dado && typeof dado === "object" && !Array.isArray(dado)
      ? dado
      : null;
  } catch {
    return null;
  }
}

/** JSON da linha de status -> painel; null se nao for JSON, nao for objeto ou passar de 64 KB. */
export function lerPainel(json: string, agora: number): PainelAgente | null {
  const lido = Bruto.safeParse(objetoDe(json));
  if (!lido.success) return null;
  const {
    model,
    effort,
    context_window: contexto,
    rate_limits: limites,
  } = lido.data;
  return {
    modelo: model
      ? { id: model.id, nome: model.display_name || model.id }
      : null,
    esforco: effort?.level ?? null,
    contexto: contexto
      ? {
          usado: porcento(contexto.used_percentage),
          tamanho: janelaDe(contexto),
          tokens: tokensDe(contexto),
        }
      : null,
    limites: limites
      ? {
          cincoHoras: limite(limites.five_hour),
          semana: limite(limites.seven_day),
        }
      : null,
    quando: agora,
  };
}

/**
 * Bytes do arquivo -> texto. O `findstr ... >` grava UTF-8 pelo Git Bash; se um dia o Claude
 * rodar a linha pelo PowerShell 5.1, o `>` grava UTF-16 com BOM (T17.0).
 */
export function textoDoArquivo(bytes: Buffer): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe)
    return bytes.subarray(2).toString("utf16le").trim();
  if (bytes[0] === 0xfe && bytes[1] === 0xff && bytes.length % 2 === 0) {
    return Buffer.from(bytes.subarray(2)).swap16().toString("utf16le").trim();
  }
  const semBom =
    bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf
      ? bytes.subarray(3)
      : bytes;
  return semBom.toString("utf8").trim();
}
