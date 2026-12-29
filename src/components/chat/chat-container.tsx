"use client";

import { useEffect, useRef, useState } from "react";
import { ChatMessage, type Message } from "@/components/chat/chat-message";
import { ChatInput } from "@/components/chat/chat-input";
import { DraftCard } from "@/components/chat/draft-card";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveCategoryIdByName } from "@/lib/ai/chat-helpers";
import { createTransactionRecord } from "@/lib/transaction/actions";
import type { TransactionDraft } from "@/lib/ai/schemas";
import { Bot } from "lucide-react";

interface WalletOption {
  id: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name: string;
  kind: "expense" | "income";
}

interface ChatContainerProps {
  wallets: WalletOption[];
  categories: CategoryOption[];
}

interface DraftEntry {
  id: string;
  draft: TransactionDraft;
}

type ChatItem =
  | { kind: "message"; data: Message }
  | { kind: "draft"; id: string; entries: DraftEntry[] }
  | { kind: "loading" };

export function ChatContainer({ wallets, categories }: ChatContainerProps) {
  const [items, setItems] = useState<ChatItem[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [items]);

  async function handleSend(message: string) {
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
    };
    setItems((prev) => [
      ...prev,
      { kind: "message", data: userMsg },
      { kind: "loading" },
    ]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });

      const data = (await res.json()) as {
        type: "text" | "drafts" | "error";
        content?: string;
        drafts?: TransactionDraft[];
        error?: string;
      };

      setItems((prev) => {
        const withoutLoading = prev.filter((i) => i.kind !== "loading");
        if (data.type === "drafts" && data.drafts && data.drafts.length > 0) {
          const entries: DraftEntry[] = data.drafts.map((draft) => ({
            id: crypto.randomUUID(),
            draft,
          }));
          return [
            ...withoutLoading,
            { kind: "draft", id: crypto.randomUUID(), entries },
          ];
        }
        const assistantMsg: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.content ?? data.error ?? "Maaf, ada kesalahan.",
        };
        return [...withoutLoading, { kind: "message", data: assistantMsg }];
      });
    } catch {
      setItems((prev) => {
        const withoutLoading = prev.filter((i) => i.kind !== "loading");
        return [
          ...withoutLoading,
          {
            kind: "message",
            data: {
              id: crypto.randomUUID(),
              role: "assistant",
              content: "Gagal terhubung ke server. Coba lagi.",
            },
          },
        ];
      });
    }
  }

  function removeDraftEntry(draftId: string) {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.kind !== "draft") return item;
          return {
            ...item,
            entries: item.entries.filter((e) => e.id !== draftId),
          };
        })
        .filter((item) => item.kind !== "draft" || item.entries.length > 0)
    );
  }

  async function handleConfirmDraft(
    draftId: string,
    draft: TransactionDraft
  ): Promise<string | null> {
    if (!draft.wallet) return "Pilih dompet terlebih dahulu.";
    if (draft.type === "transfer" && !draft.to_wallet) {
      return "Pilih dompet tujuan terlebih dahulu.";
    }

    const categoryId =
      draft.type === "transfer"
        ? null
        : resolveCategoryIdByName(draft.category, draft.type, categories);

    const res = await createTransactionRecord({
      type: draft.type,
      wallet_id: draft.wallet,
      to_wallet_id: draft.type === "transfer" ? (draft.to_wallet ?? null) : null,
      amount: draft.amount,
      occurred_at: draft.date,
      merchant: draft.description,
      source: "chat",
      idempotency_key: `chat-${draftId}`,
      items:
        draft.type === "transfer"
          ? []
          : [
              {
                name: draft.description,
                qty: 1,
                line_total: draft.amount,
                category_id: categoryId,
              },
            ],
    });

    if (!res.success) {
      return res.error;
    }

    removeDraftEntry(draftId);
    setItems((prev) => [
      ...prev,
      {
        kind: "message",
        data: {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `✅ Transaksi "${draft.description}" berhasil dicatat.`,
        },
      },
    ]);
    return null;
  }

  function handleRejectDraft(draftId: string) {
    removeDraftEntry(draftId);
  }

  const isEmpty = items.length === 0;

  return (
    <div className="flex h-[calc(100dvh-6.5rem)] flex-col">
      {/* Pesan */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {isEmpty && (
          <div className="flex flex-col items-center gap-3 pt-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <Bot className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="font-medium">Halo! Aku siap mencatat.</p>
              <p className="mt-1 max-w-[260px] text-sm text-muted-foreground">
                Ketik transaksi dalam bahasa sehari-hari. Contoh:{" "}
                <em>&quot;kopi 22rb gopay&quot;</em>
              </p>
            </div>
          </div>
        )}

        {items.map((item, i) => {
          if (item.kind === "loading") {
            return (
              <div key={i} className="flex gap-2.5">
                <Skeleton className="h-7 w-7 rounded-full" />
                <Skeleton className="h-9 w-40 rounded-2xl" />
              </div>
            );
          }
          if (item.kind === "message") {
            return <ChatMessage key={item.data.id} message={item.data} />;
          }
          return (
            <div key={item.id} className="space-y-2">
              {item.entries.map((entry) => (
                <DraftCard
                  key={entry.id}
                  draftId={entry.id}
                  draft={entry.draft}
                  wallets={wallets}
                  onConfirm={handleConfirmDraft}
                  onReject={handleRejectDraft}
                />
              ))}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        disabled={items.some((i) => i.kind === "loading")}
      />
    </div>
  );
}
