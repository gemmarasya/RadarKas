"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SendHorizonal } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({
  onSend,
  disabled = false,
  placeholder = "Ketik transaksi… contoh: makan siang 25rb gopay",
}: ChatInputProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const val = ref.current?.value.trim();
    if (!val) return;
    onSend(val);
    if (ref.current) ref.current.value = "";
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-2 border-t bg-background px-3 py-3"
    >
      <Textarea
        ref={ref}
        placeholder={placeholder}
        disabled={disabled}
        rows={1}
        onKeyDown={handleKeyDown}
        className="min-h-0 resize-none flex-1 py-2.5 text-sm"
      />
      <Button
        type="submit"
        size="icon"
        disabled={disabled}
        className="h-9 w-9 shrink-0"
        aria-label="Kirim"
      >
        <SendHorizonal className="h-4 w-4" />
      </Button>
    </form>
  );
}
