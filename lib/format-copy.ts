import * as prettier from "prettier/standalone";
import * as estree from "prettier/plugins/estree";
import * as babel from "prettier/plugins/babel";

export async function formatJsx(code: string): Promise<string> {
  const formatted = await prettier.format(code, {
    parser: "babel-ts",
    plugins: [estree, babel],
    semi: true,
    singleQuote: false,
    trailingComma: "es5",
  });
  return formatted.trimEnd() + "\n";
}
