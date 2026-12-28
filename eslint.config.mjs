import { defineConfig, globalIgnores } from "eslint/config";
import disableFormattingRules from "eslint-config-prettier/flat";
import obsidianmd from "eslint-plugin-obsidianmd";
import globals from "globals";

export default defineConfig(
  globalIgnores(["main.js", "dist"]),
  ...obsidianmd.configs.recommended,
  {
    files: ["src/**/*.{ts,mts,cts}"],
    languageOptions: { globals: globals.browser },
    rules: { "no-console": "warn", "obsidianmd/no-unsupported-api": "error" },
  },
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
    rules: { eqeqeq: "error", "prefer-const": "error" },
  },
  {
    files: ["**/*.{ts,mts,cts}"],
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["vitest.config.mts"],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "separate-type-imports" },
      ],
    },
  },
  disableFormattingRules,
);
