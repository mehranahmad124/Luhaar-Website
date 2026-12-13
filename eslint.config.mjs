import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: [".next/**", ".next-dev/**", "node_modules/**", "playwright-report/**", "test-results/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/components/admin/*"], message: "Admin components must not be imported into public code." },
          ],
        },
      ],
    },
  },
  {
    files: ["src/app/admin/**", "src/components/admin/**"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    // Admin pages link to /admin/api/export/* route handlers that return file downloads;
    // those must be plain <a> elements (client-side <Link> navigation cannot download files).
    files: ["src/app/admin/**"],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
];

export default config;
