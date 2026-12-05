import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(globalIgnores(["dist/"]), {
    files: ["**/*.ts"],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: {
        parserOptions: {
            projectService: true,
            tsconfigRootDir: import.meta.dirname,
        },
    },
    rules: {
        "func-style": ["error", "expression"],
        "no-var": "error",
        "prefer-const": "error",
        "no-restricted-syntax": [
            "error",
            {
                selector:
                    "VariableDeclaration:not([kind='const']) > VariableDeclarator[init.type=/^(ArrowFunctionExpression|FunctionExpression)$/]",
                message: "Bind function expressions with const.",
            },
        ],
        "@typescript-eslint/consistent-type-imports": "error",
        "@typescript-eslint/no-unused-vars": "warn",
    },
});
