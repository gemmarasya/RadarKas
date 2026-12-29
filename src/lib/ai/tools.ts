/**
 * Definisi function calling untuk Gemini API.
 * Sesuai spesifikasi di docs/05-ai-spec.md.
 */

import { Type, type FunctionDeclaration } from "@google/genai";

export const AI_TOOLS: FunctionDeclaration[] = [
  {
    name: "propose_transactions",
    description: "Membuat draf transaksi untuk dikonfirmasi pengguna",
    parameters: {
      type: Type.OBJECT,
      properties: {
        transactions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING, enum: ["expense", "income", "transfer"] },
              amount: { type: Type.INTEGER },
              wallet: { type: Type.STRING, nullable: true },
              to_wallet: { type: Type.STRING, nullable: true },
              description: { type: Type.STRING },
              category: { type: Type.STRING, nullable: true },
              date: { type: Type.STRING, description: "YYYY-MM-DD" },
            },
            required: ["type", "amount", "description", "date"],
          },
        },
      },
      required: ["transactions"],
    },
  },
  {
    name: "query_spending",
    description: "Ringkasan pengeluaran",
    parameters: {
      type: Type.OBJECT,
      properties: {
        start_date: { type: Type.STRING },
        end_date: { type: Type.STRING },
        group_by: {
          type: Type.STRING,
          enum: ["category", "wallet", "day", "item", "none"],
        },
        category: { type: Type.STRING, nullable: true },
      },
      required: ["start_date", "end_date", "group_by"],
    },
  },
  {
    name: "get_balances",
    description: "Saldo semua dompet",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
];
