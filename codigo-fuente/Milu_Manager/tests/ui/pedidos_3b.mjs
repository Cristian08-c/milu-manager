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
  await js("window.iniciarMilu(" + JSON.stringify(process.argv[4]) + ");true");
  await wait("!!document.querySelector('.hero')");
}
async function shot(name) {
  const res = await call("browsingContext.captureScreenshot", { context });
  fs.writeFileSync(
    "docs/fase-3b/" + name + ".png",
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
async function add(index) {
  await js("document.querySelector('[role=combobox]').focus()");
  await wait("document.querySelectorAll('[role=option]').length===2");
  await js(
    "document.querySelectorAll('[role=option]')[" + index + "].click();true",
  );
  await wait("!!document.querySelector('[data-testid=toppings-nuevos] input[aria-label=Arequipe]')");
  await wait("document.querySelector('[data-testid=toppings-nuevos] input[aria-label=Arequipe]').parentElement.textContent.includes('2.700')");
  const before = await js("document.querySelector('[data-testid=precio-unitario-nuevo]').textContent");
  await js("document.querySelector('[data-testid=toppings-nuevos] input[aria-label=Arequipe]').click();true");
  await wait("document.querySelector('[data-testid=precio-unitario-nuevo]').textContent!=="+str(before));
  const expected = index === 0 ? '56.700' : '37.800';
  await wait("document.querySelector('[data-testid=precio-unitario-nuevo]').textContent.includes("+str(expected)+")");
  await click("Agregar línea");
  await has("Borrador guardado.");
}
await open();
await click("Pedidos", "document.querySelector('nav')");
if (process.argv[5] === "1") {
  await click("Nuevo pedido");
  await field("Cliente", "Cliente de ensayo");
  await field("Entrega programada", "30/11/2026");
  await add(0);
  await add(1);
  await field("Anticipo (COP)", "15.000");
  await field("Método de pago", "1");
  await has("Borrador guardado.");
  console.log("Borrador de pedido mixto guardado.");
} else if (process.argv[5] === "2") {
  await click("Nuevo pedido");
  await has("Borrador recuperado.");
  await click("Revisar cotización");
  await has("Confirmar pedido");
  await shot("cotizacion-claro");
  await js(
    "const original=window.fetch;window.fetch=async(...args)=>{const r=await original(...args);if(String(args[0]).endsWith('/commands/create')&&r.ok)throw Error('respuesta perdida');return r};true",
  );
  await click("Confirmar");
  await has("Operación pendiente de verificar");
  console.log("Respuesta de alta perdida tras commit con anticipo.");
} else {
  await has("Operación pendiente de verificar");
  await click("Consultar y reintentar");
  await has("PED-0001");
  await has("Historial financiero");
  await click("Registrar abono");
  await field("Importe (COP)", "10.000,50");
  await field("Método de pago", "1");
  await click("Confirmar");
  await has("10.000,50");
  await click("Cambiar estado");
  await field("Estado operativo", "Listo para entregar");
  await click("Confirmar");
  await has("Listo para entregar");
  await click("Confirmar entrega");
  await click("Confirmar");
  await has("Entrega real");
  await click("Registrar abono");
  await field("Importe (COP)", "5.000");
  await field("Método de pago", "1");
  await click("Confirmar");
  await has("Abonado neto");
  await wait(
    "document.querySelectorAll('section.card .line-between').length>=5",
  );
  await js(
    "document.querySelector('[aria-label=\"Cambiar tema\"]').click();true",
  );
  await wait("document.documentElement.dataset.theme==='oscuro'");
  await wait("!document.querySelector('main .live-body').disabled");
  await shot("entrega-oscuro");
  const record = await js(
    "(async()=>{const r=await (await fetch('/api/v1/orders/1')).json();return [r.state,r.movements.length,r.paid,r.lines.length].join('|')})()",
  );
  if (record !== "Entregado|3|3000050|2") throw Error(record);
  await click("Pedidos", "document.querySelector('main')");
  await click("Nuevo pedido");
  await field("Cliente", "Pedido para devolución");
  await field("Entrega programada", "01/12/2026");
  await add(0);
  await field("Anticipo (COP)", "40.000");
  await field("Método de pago", "1");
  await click("Revisar cotización");
  await has("Anticipo 40.000 COP");
  await click("Confirmar");
  await has("PED-0002");
  await has("Historial financiero");
  await wait("document.querySelector('h1').textContent==='PED-0002'");
  await click("Editar pedido");
  await field("Unidades", "2");
  await click("Revisar cotización");
  await has("Total anterior");
  await click("Confirmar");
  await has("Historial financiero");
  await click("Cancelar pedido");
  await wait("!!document.querySelector('dialog input[type=checkbox]')");
  if (!(await js("document.querySelector('dialog [type=submit]').disabled")))
    throw Error("Devolución sin confirmación");
  await js(
    "document.querySelector('dialog input[type=checkbox]').click();true",
  );
  await click("Confirmar");
  await has("No aplica");
  const cancelled = await js(
    "(async()=>{const r=await(await fetch('/api/v1/orders/2')).json();return [r.state,r.paid,r.balance,r.movements[1]?.amount,r.lines[0].qty].join('|')})()",
  );
  if (cancelled !== "Cancelado|0|0|-4000000|2") throw Error(cancelled);
  console.log(
    "Edición desde ficha y cancelación con devolución confirmada de $40.000 verificadas.",
  );
  console.log(
    "Alta única tras reinicio, dos productos con toppings, anticipo, dos abonos, entrega con saldo, fichas en COP y dos temas verificados.",
  );
}
ws.close();
