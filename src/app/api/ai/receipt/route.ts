import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import { getCategories } from "@/lib/category/queries";
import { startOfDayJakarta, toJakartaDate } from "@/lib/finance/date";
import { buildReceiptPrompt } from "@/lib/ai/prompts";
import {
  DAILY_AI_LIMIT,
  getAiModel,
  getGeminiApiKey,
} from "@/lib/ai/config";
import {
  ALLOWED_RECEIPT_MIME_TYPES,
  MAX_RECEIPT_SIZE_BYTES,
  calculateReceiptDiff,
  detectImageMimeFromMagicBytes,
  getFileExtensionForMime,
  isReceiptExtractionUsable,
  parseReceiptExtractionJson,
} from "@/lib/ai/receipt-helpers";

const AI_UNAVAILABLE_MSG =
  "Layanan AI sedang tidak tersedia. Kamu tetap bisa mencatat transaksi secara manual.";

/**
 * API Route: Scan Struk AI (POST /api/ai/receipt)
 *
 * Aturan status `receipts` (CHECK: draft | confirmed | failed):
 * - Saat upload dan SETELAH ekstraksi AI berhasil: status TETAP "draft".
 * - Status "confirmed" HANYA diubah setelah pengguna menekan konfirmasi
 *   dan transaksi berhasil dibuat via confirmReceiptAction.
 * - Jika bukan struk atau ekstraksi gagal: status "failed".
 * - Isi struk tidak pernah ditulis ke log.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json(
      { error: "Silakan login terlebih dahulu." },
      { status: 401 }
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
    return Response.json({ error: AI_UNAVAILABLE_MSG }, { status: 503 });
  }

  if ((usageToday ?? 0) >= DAILY_AI_LIMIT) {
    return Response.json(
      {
        error: `Batas harian AI (${DAILY_AI_LIMIT} permintaan/hari) sudah tercapai. Kamu tetap bisa mencatat secara manual.`,
      },
      { status: 429 }
    );
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return Response.json({ error: AI_UNAVAILABLE_MSG }, { status: 503 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "Format unggahan tidak valid." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return Response.json(
      { error: "File foto struk wajib diunggah." },
      { status: 400 }
    );
  }

  if (file.size === 0) {
    return Response.json({ error: "File foto kosong." }, { status: 400 });
  }

  if (file.size > MAX_RECEIPT_SIZE_BYTES) {
    return Response.json(
      { error: "Ukuran file maksimal 5 MB." },
      { status: 400 }
    );
  }

  if (
    !ALLOWED_RECEIPT_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_RECEIPT_MIME_TYPES)[number]
    )
  ) {
    return Response.json(
      { error: "Format file tidak didukung. Gunakan JPEG, PNG, atau WebP." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const detectedMime = detectImageMimeFromMagicBytes(bytes);

  if (!detectedMime || detectedMime !== file.type) {
    return Response.json(
      { error: "Isi file tidak sesuai format gambar JPEG, PNG, atau WebP." },
      { status: 400 }
    );
  }

  const ext = getFileExtensionForMime(detectedMime);
  const storagePath = `${user.id}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("receipts")
    .upload(storagePath, bytes, {
      contentType: detectedMime,
      upsert: false,
    });

  if (uploadError) {
    return Response.json(
      { error: "Gagal menyimpan foto struk. Coba lagi." },
      { status: 500 }
    );
  }

  const { data: receiptRow, error: insertError } = await supabase
    .from("receipts")
    .insert({
      user_id: user.id,
      storage_path: storagePath,
      status: "draft",
    })
    .select("id")
    .single();

  if (insertError || !receiptRow) {
    await supabase.storage.from("receipts").remove([storagePath]);
    return Response.json(
      { error: "Gagal menyiapkan data struk. Coba lagi." },
      { status: 500 }
    );
  }

  const receiptId = receiptRow.id;
  const model = getAiModel();
  const startedAt = Date.now();

  let expenseCategories: Array<{ name: string }> = [];
  try {
    const allCategories = await getCategories();
    expenseCategories = allCategories
      .filter((c) => c.kind === "expense")
      .map((c) => ({ name: c.name }));
  } catch {
    expenseCategories = [];
  }

  try {
    const base64 = Buffer.from(bytes).toString("base64");
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: detectedMime,
                data: base64,
              },
            },
            {
              text: buildReceiptPrompt(expenseCategories),
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    const latencyMs = Date.now() - startedAt;
    // @google/genai 1.x: teks respons adalah properti response.text
    const rawText = response.text ?? "";
    const extraction = parseReceiptExtractionJson(rawText);

    if (!extraction) {
      await Promise.all([
        supabase
          .from("receipts")
          .update({ status: "failed" })
          .eq("id", receiptId)
          .eq("user_id", user.id),
        supabase.from("ai_logs").insert({
          user_id: user.id,
          feature: "receipt",
          model,
          latency_ms: latencyMs,
          success: false,
        }),
      ]);
      return Response.json(
        { error: "Gagal membaca isi struk. Coba foto ulang yang lebih jelas." },
        { status: 422 }
      );
    }

    if (!extraction.is_receipt) {
      await Promise.all([
        supabase
          .from("receipts")
          .update({
            extraction: extraction as unknown as Json,
            status: "failed",
          })
          .eq("id", receiptId)
          .eq("user_id", user.id),
        supabase.from("ai_logs").insert({
          user_id: user.id,
          feature: "receipt",
          model,
          latency_ms: latencyMs,
          success: true,
        }),
      ]);
      return Response.json({
        is_receipt: false,
        receiptId,
      });
    }

    const usable = isReceiptExtractionUsable(extraction);
    if (!usable.valid) {
      await Promise.all([
        supabase
          .from("receipts")
          .update({
            extraction: extraction as unknown as Json,
            status: "failed",
          })
          .eq("id", receiptId)
          .eq("user_id", user.id),
        supabase.from("ai_logs").insert({
          user_id: user.id,
          feature: "receipt",
          model,
          latency_ms: latencyMs,
          success: false,
        }),
      ]);
      return Response.json({ error: usable.reason }, { status: 422 });
    }

    // Status TETAP "draft" sampai pengguna menekan konfirmasi dan transaksi berhasil dibuat.
    const { error: updateErr } = await supabase
      .from("receipts")
      .update({
        extraction: extraction as unknown as Json,
        status: "draft",
      })
      .eq("id", receiptId)
      .eq("user_id", user.id);

    await supabase.from("ai_logs").insert({
      user_id: user.id,
      feature: "receipt",
      model,
      latency_ms: latencyMs,
      success: !updateErr,
    });

    if (updateErr) {
      return Response.json(
        { error: "Gagal menyimpan draf hasil scan." },
        { status: 500 }
      );
    }

    const diff = calculateReceiptDiff(extraction.items, extraction.total);

    return Response.json({
      ...extraction,
      receiptId,
      diff,
      status: "draft",
    });
  } catch {
    const latencyMs = Date.now() - startedAt;
    await Promise.all([
      supabase
        .from("receipts")
        .update({ status: "failed" })
        .eq("id", receiptId)
        .eq("user_id", user.id),
      supabase.from("ai_logs").insert({
        user_id: user.id,
        feature: "receipt",
        model,
        latency_ms: latencyMs,
        success: false,
      }),
    ]);

    return Response.json({ error: AI_UNAVAILABLE_MSG }, { status: 503 });
  }
}
