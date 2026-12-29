import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Larang any implisit — paksa TypeScript strict
      "@typescript-eslint/no-explicit-any": "error",
      // no-floating-promises butuh parserOptions type-info — aktifkan di Tahap 2+
      // "@typescript-eslint/no-floating-promises": "error",
    },
  },
];

export default eslintConfig;
