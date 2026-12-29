import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { createClient } from "@/lib/supabase/server";
import { getWallets } from "@/lib/wallet/queries";
import { getCategories } from "@/lib/category/queries";
import {
  endOfDayJakarta,
  startOfDayJakarta,
  toJakartaDate,
} from "@/lib/finance/date";
import { buildChatSystemPrompt } from "@/lib/ai/prompts";
import { AI_TOOLS } from "@/lib/ai/tools";
import {
  ProposeTransactionsSchema,
  QuerySpendingSchema,
  type QuerySpending,
} from "@/lib/ai/schemas";
import {
  DAILY_AI_LIMIT,
  getAiModel,
  getGeminiApiKey,
} from "@/lib/ai/config";
import {
  ChatRequestSchema,
  formatBalancesReply,
  formatSpendingReply,
} from "@/lib/ai/chat-helpers";

const AI_UNAVAILABLE_MSG =
  "Layanan AI sedang tidak tersedia. Kamu tetap bisa mencatat transaksi secara manual.";

async function handleQuerySpending(
  supabase: Awaited<ReturnType<typeof createClient>>,
  args: QuerySpending,
  wallets: Array<{ id: string; name: string }>,
  categories: Array<{ id: string; name: string }>
): Promise<string> {
  const startIso = startOfDayJakarta(args.start_date);
  const endIso = endOfDayJakarta(args.end_date);

  const { data: txRows, error: txError } = await supabase
    .from("transactions")
    .select("id, wallet_id, amount, occurred_at")
    .eq("type", "expense")
    .gte("occurred_at", startIso)
    .lte("occurred_at", endIso);

  if (txError) {
    return "Maaf, gagal mengambil data pengeluaran saat ini.";
  }

  const transactions = (txRows ?? []).map((t) => ({
    id: t.id,
    walletId: t.wallet_id,
    amount: Number(t.amount),
    occurredAt: t.occurred_at,
  }));

  if (transactions.length === 0) {
    return formatSpendingReply({
      startDate: args.start_date,
      endDate: args.end_date,
      total: 0,
      rows: [],
      categoryFilter: args.category ?? null,
    });
  }

  const txIds = transactions.map((t) => t.id);
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));
  const walletNameMap = new Map(wallets.map((w) => [w.id, w.name]));

  const needsItems =
    args.group_by === "category" ||
    args.group_by === "item" ||
    Boolean(args.category);

  let items: Array<{
    transactionId: string;
    categoryName: string;
    name: string;
    lineTotal: number;
  }> = [];

  if (needsItems) {
    const { data: itemRows, error: itemError } = await supabase
      .from("transaction_items")
      .select("transaction_id, category_id, name, line_total")
      .in("transaction_id", txIds);

    if (itemError) {
      return "Maaf, gagal mengambil rincian pengeluaran saat ini.";
    }

    items = (itemRows ?? []).map((it) => ({
      transactionId: it.transaction_id,
      categoryName: it.category_id
        ? categoryNameMap.get(it.category_id) ?? "Tanpa kategori"
        : "Tanpa kategori",
      name: it.name,
      lineTotal: Number(it.line_total),
    }));

    if (args.category) {
      const filter = args.category.trim().toLowerCase();
      items = items.filter((it) =>
        it.categoryName.toLowerCase().includes(filter)
      );
    }
  }

  if (args.category) {
    const total = items.reduce((s, it) => s + it.lineTotal, 0);
    const txById = new Map(transactions.map((t) => [t.id, t]));
    const grouped = new Map<string, number>();

    for (const it of items) {
      const tx = txById.get(it.transactionId);
      if (!tx) continue;
      let key = it.categoryName;
      if (args.group_by === "wallet") {
        key = walletNameMap.get(tx.walletId) ?? "Dompet";
      } else if (args.group_by === "day") {
        key = toJakartaDate(tx.occurredAt);
      } else if (args.group_by === "item") {
        key = it.name;
      }
      grouped.set(key, (grouped.get(key) ?? 0) + it.lineTotal);
    }

    const rows = Array.from(grouped.entries())
      .map(([label, amount]) => ({ label, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 15);

    return formatSpendingReply({
      startDate: args.start_date,
      endDate: args.end_date,
      total,
      rows: args.group_by === "none" ? [] : rows,
      categoryFilter: args.category,
    });
  }

  const total = transactions.reduce((s, t) => s + t.amount, 0);
  const grouped = new Map<string, number>();

  if (args.group_by === "category") {
    for (const it of items) {
      grouped.set(
        it.categoryName,
        (grouped.get(it.categoryName) ?? 0) + it.lineTotal
      );
    }
  } else if (args.group_by === "item") {
    for (const it of items) {
      grouped.set(it.name, (grouped.get(it.name) ?? 0) + it.lineTotal);
    }
  } else if (args.group_by === "wallet") {
    for (const tx of transactions) {
      const label = walletNameMap.get(tx.walletId) ?? "Dompet";
      grouped.set(label, (grouped.get(label) ?? 0) + tx.amount);
    }
  } else if (args.group_by === "day") {
    for (const tx of transactions) {
      const label = toJakartaDate(tx.occurredAt);
      grouped.set(label, (grouped.get(label) ?? 0) + tx.amount);
    }
  }

  const rows =
    args.group_by === "none"
      ? []
      : Array.from(grouped.entries())
          .map(([label, amount]) => ({ label, amount }))
          .sort((a, b) => (args.group_by === "day" ? a.label.localeCompare(b.label) : b.amount - a.amount))
          .slice(0, 15);

  return formatSpendingReply({
    startDate: args.start_date,
    endDate: args.end_date,
    total,
    rows,
  });
}

/**
 * API Route: Chat AI (POST /api/ai/chat)
 * Output AI tidak pernah langsung disimpan — selalu dikembalikan sebagai draf
 * atau jawaban baca dari database. Isi pesan tidak pernah ditulis ke log.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json(
      { type: "error", content: "Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { type: "error", content: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsedReq = ChatRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return Response.json(
      {
        type: "error",
        content: parsedReq.error.issues[0]?.message ?? "Pesan tidak valid.",
      },
      { status: 400 }
    );
  }

  // Rate limit harian per pengguna (zona WIB, NFR-06)
  const todayWib = toJakartaDate(new Date());
  const { count: usageToday, error: countError } = await supabase
    .from("ai_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", startOfDayJakarta(todayWib));

  if (countError) {
    return Response.json(
      { type: "error", content: AI_UNAVAILABLE_MSG },
      { status: 503 }
    );
  }

  if ((usageToday ?? 0) >= DAILY_AI_LIMIT) {
    return Response.json(
      {
        type: "error",
        content: `Batas harian AI (${DAILY_AI_LIMIT} pesan/hari) sudah tercapai. Kamu tetap bisa mencatat secara manual.`,
      },
      { status: 429 }
    );
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return Response.json(
      { type: "error", content: AI_UNAVAILABLE_MSG },
      { status: 503 }
    );
  }

  const model = getAiModel();
  const startedAt = Date.now();

  let wallets: Awaited<ReturnType<typeof getWallets>>;
  let categories: Awaited<ReturnType<typeof getCategories>>;
  try {
    [wallets, categories] = await Promise.all([
      getWallets(),
      getCategories(),
    ]);
  } catch {
    return Response.json(
      { type: "error", content: "Gagal memuat data dompet dan kategori." },
      { status: 500 }
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: parsedReq.data.message,
      config: {
        systemInstruction: buildChatSystemPrompt({
          wallets: wallets.map((w) => ({ name: w.name, type: w.type })),
          categories: categories.map((c) => ({ name: c.name, kind: c.kind })),
        }),
        tools: [{ functionDeclarations: AI_TOOLS }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      },
    });

    const latencyMs = Date.now() - startedAt;
    const call = response.functionCalls?.[0];

    if (call?.name === "propose_transactions") {
      const parsedDrafts = ProposeTransactionsSchema.safeParse(call.args);
      await supabase.from("ai_logs").insert({
        user_id: user.id,
        feature: "chat",
        model,
        latency_ms: latencyMs,
        success: parsedDrafts.success,
      });

      if (!parsedDrafts.success) {
        return Response.json({
          type: "text",
          content:
            "Maaf, aku belum bisa menangkap detail transaksinya dengan tepat. Coba sebutkan nominal dan keterangannya lagi ya.",
        });
      }

      return Response.json({
        type: "drafts",
        drafts: parsedDrafts.data.transactions,
      });
    }

    if (call?.name === "query_spending") {
      const parsedQuery = QuerySpendingSchema.safeParse(call.args);
      await supabase.from("ai_logs").insert({
        user_id: user.id,
        feature: "chat",
        model,
        latency_ms: latencyMs,
        success: parsedQuery.success,
      });

      if (!parsedQuery.success) {
        return Response.json({
          type: "text",
          content: "Maaf, rentang tanggal pertanyaan kurang jelas. Coba ulangi lagi ya.",
        });
      }

      const content = await handleQuerySpending(
        supabase,
        parsedQuery.data,
        wallets.map((w) => ({ id: w.id, name: w.name })),
        categories.map((c) => ({ id: c.id, name: c.name }))
      );
      return Response.json({ type: "text", content });
    }

    if (call?.name === "get_balances") {
      await supabase.from("ai_logs").insert({
        user_id: user.id,
        feature: "chat",
        model,
        latency_ms: latencyMs,
        success: true,
      });
      return Response.json({
        type: "text",
        content: formatBalancesReply(
          wallets.map((w) => ({ name: w.name, balance: w.balance }))
        ),
      });
    }

    // Respons teks biasa — @google/genai 1.x memakai properti response.text
    const text = response.text?.trim();
    await supabase.from("ai_logs").insert({
      user_id: user.id,
      feature: "chat",
      model,
      latency_ms: latencyMs,
      success: Boolean(text),
    });

    return Response.json({
      type: "text",
      content: text || "Maaf, aku belum mengerti. Bisa diperjelas lagi?",
    });
  } catch {
    const latencyMs = Date.now() - startedAt;
    await supabase.from("ai_logs").insert({
      user_id: user.id,
      feature: "chat",
      model,
      latency_ms: latencyMs,
      success: false,
    });

    return Response.json(
      { type: "error", content: AI_UNAVAILABLE_MSG },
      { status: 503 }
    );
  }
}
