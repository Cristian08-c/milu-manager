import fs from 'node:fs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws;
for(let i=0;i<60;i++){try{ws=new WebSocket('ws://127.0.0.1:'+process.argv[2]+'/session');await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});break}catch{await sleep(150)}}
let id=0;
function call(method,params){return new Promise((resolve,reject)=>{const current=++id;function on(e){const m=JSON.parse(e.data);if(m.id!==current)return;ws.removeEventListener('message',on);m.type==='error'?reject(Error(m.message)):resolve(m.result)}ws.addEventListener('message',on);ws.send(JSON.stringify({id:current,method,params}))})}
await call('session.new',{capabilities:{alwaysMatch:{}}});
const context=(await call('browsingContext.getTree',{})).contexts[0].context;
const url=process.argv[3]+'/';
async function js(expression){const v=await call('script.evaluate',{expression,target:{context},awaitPromise:true});if(v.type==='exception')throw Error(v.exceptionDetails.text);return v.result.value}
async function wait(expr){for(let i=0;i<80;i++){if(await js(expr))return;await sleep(50)}throw Error(expr)}
async function open(){await call('browsingContext.navigate',{context,url,wait:'complete'});await js("window.iniciarMilu("+JSON.stringify(process.argv[4])+");true");await wait("!!document.querySelector('form,.hero')")}
async function shot(name){const res=await call('browsingContext.captureScreenshot',{context});fs.writeFileSync((process.env.MILU_CAPTURAS||'docs/fase-3a')+'/'+name+'.png',Buffer.from(res.data,'base64'))}
const str=JSON.stringify;
async function click(text, scope="document"){
 const expr="[..."+scope+".querySelectorAll('button')].find(b=>b.textContent.trim()==="+str(text)+"&&!b.disabled&&!b.closest('fieldset:disabled'))";
 await wait("!!("+expr+")"); await js("("+expr+").click();true");
}
async function has(text){await wait("document.body.innerText.includes("+str(text)+")")}
async function edit(selector,value){await wait("!!document.querySelector("+str(selector)+")"); await js("(()=>{const el=document.querySelector("+str(selector)+");const sel=el.tagName==='SELECT';Object.getOwnPropertyDescriptor(sel?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,"+str(value)+");el.dispatchEvent(new Event(sel?'change':'input',{bubbles:true}));return true})()")}
async function submit(scope='document') {await js(scope+".querySelector('form').requestSubmit();true");await wait("!document.querySelector('fieldset:disabled')")}
async function close(){await js("document.querySelector('dialog [aria-label=\"Cerrar diálogo\"]').click();true");await wait("!document.querySelector('dialog[open]')")}
async function goProducts(){await click('Productos',"document.querySelector('nav')");await has('Productos y recetas')}
async function catalog(){return JSON.parse(await js("(async()=>JSON.stringify(await(await fetch('/api/v1/catalog/workspace')).json()))()"))}
await open();
if(process.argv[5]==='1'){
 await shot('configuracion-claro');
 await click('Continuar');await has('Precios y pagos');await click('Continuar');await has('Apariencia');
 await js("document.querySelector('.theme-choice.oscuro').click();true");await click('Continuar');await has('Copias y apertura');await click('Abrir Milú Manager');await wait("!!document.querySelector('.hero')");
 await goProducts();await click('Gestionar productos');await edit('dialog [name=name]','Producto de prueba');await submit("document.querySelector('dialog')");await has('Cambios guardados.');
 if(!(await catalog()).products.some(x=>x.name==='Producto de prueba'))throw Error('Alta no persistida');await close();
}else{
 await goProducts();await wait("document.documentElement.dataset.theme==='oscuro'");
 if(!(await catalog()).products.some(x=>x.name==='Producto de prueba'))throw Error('Alta no recuperada');
 await click('Gestionar productos');await edit('dialog select:not([name])','0');await edit('dialog [name=name]','Producto editado');await submit("document.querySelector('dialog')");await has('Cambios guardados.');await close();
 await click('Sabores');await edit('dialog [name=name]','Sabor de prueba');await submit("document.querySelector('dialog')");await has('Cambios guardados.');await close();
 await click('Nueva variante');await submit("document.querySelector('.live-editor')");await has('Crear receta');
 await edit('[aria-label="Ingrediente · fila 1"]','Ingrediente de prueba');await edit('[aria-label="Cantidad · fila 1"]','250');await edit('[aria-label="Precio de compra · fila 1"]','1000');await edit('[name=labor]','100');await edit('[name=indirect]','50');
 if(process.env.MILU_REVISAR_RECETA)await shot('receta-compacta');await submit("document.querySelector('.live-editor')");await has('Receta guardada');
 const saved=await catalog();if(saved.recipes.at(-1).base!==40000||saved.recipes.at(-1).suggested!==54000)throw Error('Costo o precio incorrecto');
 await click('Productos',"document.querySelector('main')");await has('Productos y recetas');await has('540');await shot('productos-oscuro');
 await click('Toppings');await click('Nuevo topping');await edit('dialog [name=name]','Topping de prueba');await edit('dialog [name=cost]','100');await submit("document.querySelector('dialog')");await has('Cambios guardados.');await close();
 await click('Gestionar excepciones');await edit('dialog [name=cost]','25');await submit("document.querySelector('dialog')");await has('Cambios guardados.');await close();
 if((await catalog()).overrides.at(-1).cost!==2500)throw Error('Excepción incorrecta');
 await click('Productos y recetas');await click('Gestionar productos');await edit('dialog select:not([name])','0');await js("window.confirm=()=>true;document.querySelector('dialog [name=active]').click();true");await submit("document.querySelector('dialog')");await has('Cambios guardados.');await close();
 if((await catalog()).products[0].active!==0)throw Error('No se desactivó el producto');
 await click('Sabores');await edit('dialog [name=name]','Sabor de prueba');await submit("document.querySelector('dialog')");await has('No se guardó el cambio');
 await js("window.fetch=async()=>{throw Error()};document.querySelector('dialog form').requestSubmit();true");await has('No se guardó el cambio');await close();await has('conexión local');
 console.log('Firefox: configuración de cuatro pasos, persistencia, catálogo, receta, desactivación, excepciones y errores verificados.');
}
ws.close();
