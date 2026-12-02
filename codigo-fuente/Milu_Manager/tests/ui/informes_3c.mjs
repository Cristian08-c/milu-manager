import fs from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60; i++) {
  try {
    ws = new WebSocket("ws://127.0.0.1:" + process.argv[2] + "/session");
    await new Promise((r, j) => {
      ws.onopen = r;
      ws.onerror = j;
    });
    break;
  } catch {
    await sleep(150);
  }
}
let id = 0;
function call(method, params) {
  return new Promise((resolve, reject) => {
    const current = ++id;
    function on(e) {
      const m = JSON.parse(e.data);
      if (m.id !== current) return;
      ws.removeEventListener("message", on);
      m.type === "error" ? reject(Error(m.message)) : resolve(m.result);
    }
    ws.addEventListener("message", on);
    ws.send(JSON.stringify({ id: current, method, params }));
  });
}
await call("session.new", { capabilities: { alwaysMatch: {} } });
const context = (await call("browsingContext.getTree", {})).contexts[0].context;
const url = process.argv[3] + "/";
async function js(expression) {
  const v = await call("script.evaluate", {
    expression,
    target: { context },
    awaitPromise: true,
  });
  if (v.type === "exception") throw Error(v.exceptionDetails.text);
  return v.result.value;
}
async function wait(expr) {
  for (let i = 0; i < 80; i++) {
    if (await js(expr)) return;
    await sleep(50);
  }
  throw Error(expr);
}
async function open() {
  await call("browsingContext.navigate", { context, url, wait: "complete" });
  await js("window.iniciarMilu(" + JSON.stringify(process.env.MILU_TEST_SESSION) + ");true");
  await wait("!!document.querySelector('.hero')");
}
async function shot(name) {
  const res = await call("browsingContext.captureScreenshot", { context });
  fs.writeFileSync(
    "docs/fase-3c/" + name + ".png",
    Buffer.from(res.data, "base64"),
  );
}
const str = JSON.stringify;
async function click(text, scope = "document") {
  const expr =
    "Array.from(" +
    scope +
    ".querySelectorAll('button')).find(b=>b.textContent.trim()===" +
    str(text) +
    "&&!b.disabled&&!b.closest('fieldset:disabled'))";
  await wait("!!(" + expr + ")");
  await js("(" + expr + ").click();true");
}
async function has(text) {
  await wait("document.body.innerText.includes(" + str(text) + ")");
}
async function field(label, value) {
  await wait(
    "[...document.querySelectorAll('label span')].some(e=>e.textContent===" +
      str(label) +
      ")",
  );
  await js(
    "(()=>{const el=[...document.querySelectorAll('label')].find(l=>l.querySelector('span')?.textContent===" +
      str(label) +
      ").querySelector('input,select'); const sel=el.tagName==='SELECT';Object.getOwnPropertyDescriptor(sel?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el," +
      str(value) +
      ");el.dispatchEvent(new Event(sel?'change':'input',{bubbles:true}))})()",
  );
}
await open();
await has("Indicadores globales");
await js("document.querySelector('button.period').click();true");
await field("Mes","11");await field("Año","2026");
await js("document.querySelector('dialog form').requestSubmit();true");
await has("54.000");await has("38.999,50");
await shot("inicio-claro");
await click("PED-0001");await has("Historial financiero");await has("Entrega real");
await click("Finanzas","document.querySelector('nav')");
await js("document.querySelector('button.period').click();true");
await field("Mes","11");await field("Año","2026");
await js("document.querySelector('dialog form').requestSubmit();true");
await click("Caja");await has("Devolución");await has("18.000");
await js("document.querySelector('[aria-label=\"Cambiar tema\"]').click();true");
await wait("document.documentElement.dataset.theme==='oscuro' && !document.querySelector('main .live-body').disabled");
await shot("finanzas-oscuro");
await click("Informes y exportaciones");await field("Informe","sales");
await click("Guardar XLSX");await has("Completado · informe.xlsx");
await click("Ajustes","document.querySelector('nav')");await click("Crear respaldo manual");await has("Completado · manual.sqlite");
await click("Restaurar respaldo");await has("Copia preventiva".toLowerCase());
await js("window.alert=()=>{};true");await click("Confirmar");
await wait("document.readyState==='complete'&&!document.querySelector('.shell')");
const oldSession=await js("(async()=> (await fetch('/api/v1/settings')).status)()");
if(oldSession!==403)throw Error("La sesión anterior sigue activa");
await js("window.iniciarMilu("+JSON.stringify(process.env.MILU_TEST_SESSION)+");true");
await has("Indicadores globales");await has("38.999,50");
console.log("Inicio, ficha desde actividad, caja de noviembre, temas claro y oscuro, exportación, copia, restauración y renovación de sesión verificados en Firefox.");
ws.close();
