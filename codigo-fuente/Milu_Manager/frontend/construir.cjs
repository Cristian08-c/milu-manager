// Compilación sin red del prototipo de revisión. El HTML empaqueta sus recursos.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
process.chdir(__dirname);
const lock = require("./vendor/recursos.lock.json");
const compiler = [
  process.env.MILU_TYPESCRIPT,
  "typescript",
  "/usr/share/code/resources/app/extensions/node_modules/typescript/lib/typescript.js",
]
  .filter(Boolean)
  .map((p) => {
    try {
      return require.resolve(p);
    } catch {
      return null;
    }
  })
  .find(Boolean);
if (!compiler)
  throw Error(
    "Se requiere TypeScript " +
      lock.typescript +
      " para recompilar. Usa MILU_TYPESCRIPT para indicar su ubicación.",
  );
const ts = require(compiler);
if (ts.version !== lock.typescript)
  throw Error("La versión fijada de TypeScript es " + lock.typescript);
const live = process.argv.includes("--desktop");
const src = live ? ["src/demo.ts","src/ui.tsx","src/preferencias.tsx","src/api.ts","src/pedidos_live.tsx","src/indicadores.tsx","src/informes_live.tsx","src/live.tsx"] : [
  "demo.ts",
  "ui.tsx",
  "indicadores.tsx",
  "inicio.tsx",
  "pedidos.tsx",
  "productos.tsx",
  "finanzas.tsx",
  "preferencias.tsx",
  "ajustes.tsx",
  "app.tsx",
].map((f) => "src/" + f);
const options = {
  target: ts.ScriptTarget.ES2021,
  module: ts.ModuleKind.None,
  jsx: ts.JsxEmit.React,
  strict: true,
  allowUmdGlobalAccess: true,
  types: ["react"],
  skipLibCheck: true,
  lib: ["lib.es2021.d.ts", "lib.dom.d.ts"],
  ignoreDeprecations: "6.0",
};
const program = ts.createProgram(src, options);
const diagnostics = ts.getPreEmitDiagnostics(program);
if (diagnostics.length) {
  console.error(
    ts.formatDiagnosticsWithColorAndContext(diagnostics, {
      getCurrentDirectory: process.cwd,
      getCanonicalFileName: (x) => x,
      getNewLine: () => "\n",
    }),
  );
  process.exit(1);
}
const vendor = Object.entries(lock.sha256)
  .sort(
    ([a], [b]) =>
      Number(a.startsWith("react-dom")) - Number(b.startsWith("react-dom")),
  )
  .map(([f, digest]) => {
    const data = fs.readFileSync(path.join("vendor", f));
    if (crypto.createHash("sha256").update(data).digest("hex") !== digest)
      throw Error("Recurso diferente al lock: " + f);
    return data.toString();
  });
const app = [];
program.emit(undefined, (name, data) => {
  if (name.endsWith(".js")) app.push(data);
});
const css = fs.readFileSync("src/taller.css", "utf8");
const script = [...vendor, ...app]
  .join("\n")
  .replaceAll("</script", "<\\/script")
  .replace(
    /__(MARCA|SELLO)__/g,
    (_, asset) =>
      "data:image/webp;base64," +
      fs
        .readFileSync("src/" + asset.toLowerCase() + ".webp")
        .toString("base64"),
  );
const html =
  '<!doctype html><html lang="es-CO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-' +
  crypto.createHash("sha256").update(script).digest("base64") +
  "'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'\"><title>Milú Manager · Prototipo visual</title><style>" +
  css +
  '</style></head><body><div id="root"></div><script>' +
  script +
  "</script></body></html>";
if (live) fs.writeFileSync("../desktop/Milu-Manager.html", html.replace("connect-src 'none'", "connect-src 'self'").replace(" · Prototipo visual",""));
else fs.writeFileSync("../prototipo/Milu-Manager.html", html);
console.log("Tipos verificados y prototipo autocontenido generado.");
