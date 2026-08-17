/**
 * Lectura de remitos con IA: le mandamos la foto/PDF a Claude y le pedimos que devuelva
 * los datos estructurados (fecha, items, cantidades, montos) usando un "tool" forzado, así
 * la respuesta siempre es JSON válido y no texto libre para parsear.
 *
 * "Aprendizaje" por proveedor: cada proveedor tiene un campo `instruccionesExtraccion` editable
 * a mano (ver /proveedores) donde Rodrigo puede anotar reglas específicas de su formato
 * ("declara cajones de 12, multiplicar"), y eso se suma siempre al prompt de este proveedor.
 */

const MODEL = "claude-sonnet-5";

export type ItemExtraido = {
  nombreLeido: string;
  cantidad: number;
  unidad: string | null;
  precioUnitario: number | null;
  importe: number | null;
};

export type RemitoExtraido = {
  numeroRemito: string | null;
  fecha: string | null;
  fechaCobro: string | null;
  saldoInformadoProveedor: number | null;
  montoTotal: number | null;
  items: ItemExtraido[];
  notasInterpretacion: string | null;
};

const HERRAMIENTA = {
  name: "reportar_remito",
  description:
    "Reporta los datos extraídos de la foto o PDF de un remito/factura de proveedor.",
  input_schema: {
    type: "object" as const,
    properties: {
      numeroRemito: { type: ["string", "null"], description: "Número de remito o comprobante, si figura" },
      fecha: {
        type: ["string", "null"],
        description: "Fecha de entrega del remito, formato YYYY-MM-DD. null si no se puede determinar.",
      },
      fechaCobro: {
        type: ["string", "null"],
        description:
          "Fecha de vencimiento/cobro que el proveedor informa en el comprobante (si la declara explícitamente), formato YYYY-MM-DD.",
      },
      saldoInformadoProveedor: {
        type: ["number", "null"],
        description: "Saldo acumulado de cuenta corriente que el proveedor declara al pie del comprobante, si figura.",
      },
      montoTotal: { type: ["number", "null"], description: "Monto total del remito." },
      items: {
        type: "array",
        description:
          "Cada renglón de producto. Si el remito declara presentaciones (ej. 'cajones de 12', 'bultos x 6') " +
          "la cantidad tiene que venir YA MULTIPLICADA al total de unidades (2 cajones de 12 = cantidad 24), no la cantidad de presentaciones.",
        items: {
          type: "object" as const,
          properties: {
            nombreLeido: { type: "string", description: "Nombre del producto tal como figura en el remito." },
            cantidad: { type: "number", description: "Cantidad total (ya multiplicada si aplica)." },
            unidad: { type: ["string", "null"], description: "kg, unidad, litro, etc. si se puede inferir." },
            precioUnitario: { type: ["number", "null"] },
            importe: { type: ["number", "null"], description: "Importe de ese renglón si figura." },
          },
          required: ["nombreLeido", "cantidad"],
        },
      },
      notasInterpretacion: {
        type: ["string", "null"],
        description:
          "Cualquier supuesto que hiciste, ambigüedad, o algo que convenga que un humano revise antes de confirmar.",
      },
    },
    required: ["items"],
  },
};

export async function extraerRemitoConIA(opts: {
  archivoBase64: string;
  contentType: string;
  providerNombre: string;
  productos: { nombre: string; aliasRemito: string | null; unidad: string }[];
  instruccionesExtraccion: string | null;
}): Promise<{ data: RemitoExtraido; crudo: string } | { error: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return { error: "Falta configurar ANTHROPIC_API_KEY en las variables de entorno." };
  }

  const catalogo = opts.productos
    .map((p) => `- ${p.nombre}${p.aliasRemito ? ` (alias en remito: "${p.aliasRemito}")` : ""} — unidad: ${p.unidad}`)
    .join("\n");

  const contentBlockType = opts.contentType === "application/pdf" ? "document" : "image";

  const systemPrompt = [
    "Sos un asistente que lee remitos y facturas de proveedores de un local gastronómico y extrae los datos",
    "en formato estructurado. Trabajás en español (Argentina). Los números decimales pueden venir con coma",
    "o punto — normalizalos siempre a punto decimal en la respuesta.",
    "",
    `Proveedor de este remito: ${opts.providerNombre}.`,
    catalogo ? `Catálogo de productos conocidos de este proveedor:\n${catalogo}` : "",
    opts.instruccionesExtraccion
      ? `Instrucciones específicas para leer remitos de este proveedor (cargadas por el dueño del local):\n${opts.instruccionesExtraccion}`
      : "",
    "",
    "Reglas generales:",
    "- Si el remito declara presentaciones (cajones, bultos, packs) con una cantidad de unidades por presentación,",
    "  reportá la cantidad TOTAL ya multiplicada (2 cajones de 12 = 24), y contá lo que hiciste en notasInterpretacion.",
    "- Si un nombre leído se corresponde claramente con un producto del catálogo (por nombre o alias), usá el nombre",
    "  tal como aparece en el catálogo como referencia, pero igual reportá nombreLeido tal cual salió en el remito.",
    "- Si algo no se entiende o el comprobante está borroso/incompleto, no inventes: dejá el campo en null y explicalo",
    "  en notasInterpretacion para que un humano lo revise.",
    "- Llamá siempre a la herramienta reportar_remito con lo que hayas podido leer, aunque sea parcial.",
  ]
    .filter(Boolean)
    .join("\n");

  const mediaBlock =
    contentBlockType === "document"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: opts.archivoBase64 } }
      : { type: "image", source: { type: "base64", media_type: opts.contentType, data: opts.archivoBase64 } };

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4096,
      system: systemPrompt,
      tools: [HERRAMIENTA],
      tool_choice: { type: "tool", name: "reportar_remito" },
      messages: [
        {
          role: "user",
          content: [
            mediaBlock,
            { type: "text", text: "Leé este remito y llamá a reportar_remito con los datos que encuentres." },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const texto = await res.text().catch(() => "");
    return { error: `La IA no pudo procesar el remito (HTTP ${res.status}). ${texto.slice(0, 300)}` };
  }

  const json = await res.json();
  const toolUse = (json.content ?? []).find((b: { type: string }) => b.type === "tool_use");
  if (!toolUse) {
    return { error: "La IA no devolvió datos estructurados. Probá con una foto más clara o cargalo a mano." };
  }

  const input = toolUse.input as Partial<RemitoExtraido>;
  const data: RemitoExtraido = {
    numeroRemito: input.numeroRemito ?? null,
    fecha: input.fecha ?? null,
    fechaCobro: input.fechaCobro ?? null,
    saldoInformadoProveedor: input.saldoInformadoProveedor ?? null,
    montoTotal: input.montoTotal ?? null,
    items: Array.isArray(input.items) ? input.items : [],
    notasInterpretacion: input.notasInterpretacion ?? null,
  };

  return { data, crudo: JSON.stringify(json) };
}

/** Intenta hacer matchear el nombre leído del remito contra el catálogo del proveedor. */
export function matchearProducto<T extends { id: number; nombre: string; aliasRemito: string | null }>(
  nombreLeido: string,
  productos: T[]
): T | null {
  const normalizar = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  const leido = normalizar(nombreLeido);
  if (!leido) return null;

  for (const p of productos) {
    if (normalizar(p.nombre) === leido) return p;
    if (p.aliasRemito && normalizar(p.aliasRemito) === leido) return p;
  }
  for (const p of productos) {
    if (leido.includes(normalizar(p.nombre)) || normalizar(p.nombre).includes(leido)) return p;
    if (p.aliasRemito && (leido.includes(normalizar(p.aliasRemito)) || normalizar(p.aliasRemito).includes(leido))) {
      return p;
    }
  }
  return null;
}
