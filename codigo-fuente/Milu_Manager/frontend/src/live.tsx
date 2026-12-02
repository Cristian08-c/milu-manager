declare const ReactDOM: {render:(node:React.ReactElement,root:HTMLElement)=>void};
type Entry = Record<string,any>;
const collections:Record<string,string>={products:"Productos",flavors:"Sabores",variants:"Variantes",recipes:"Recetas",toppings:"Toppings",overrides:"Excepciones",markup:"Recargo"};
const freshIngredient=()=>({name:"",qty:"",used:"g",bought:"kg",price:""});
type CatalogSave=(kind:string,d:Entry,after?:(result:Entry)=>void)=>Promise<boolean>;
function Editor({kind,db,save,variantId,initialId,after}:{kind:string;db:Record<string,Entry[]>;save:CatalogSave;variantId?:number;initialId?:number;after?:(result:Entry)=>void}) {
  const allRows=db[kind] || [];
  const latest=React.useMemo(()=>{const map=new Map<number,Entry>();for(const r of db.recipes){if(!map.has(r.variant)||map.get(r.variant)!.version<r.version)map.set(r.variant,r)}return map},[db.recipes]);
  const rows=kind==="recipes"?Array.from(latest.values()).filter(r=>variantId===undefined||r.variant===variantId):allRows;
  const initialIndex=initialId===undefined?-1:rows.findIndex(r=>r.id===initialId);
  const [selected,select]=useState(initialIndex<0?"":String(initialIndex)), [lines,setLines]=useState<Entry[]>(()=>kind==="recipes"&&initialIndex>=0?db.ingredients.filter(x=>x.recipe===rows[initialIndex].id).map(x=>({...x,price:x.price/100})):[freshIngredient()]);
  const row=rows[Number(selected)] && selected!=="" ? rows[Number(selected)] : {};
  const [feedback,setFeedback]=useState("");
  const options=(label:string,name:string,values:[string|number,string][],value=row[name])=><Field label={label}><select name={name} required defaultValue={value}>{values.map(([key,text])=><option value={key} key={key}>{text}</option>)}</select></Field>;
  const input=(label:string,name:string,value=row[name],required=true)=><Field label={label}><input required={required} name={name} pattern={name==="name"?undefined:"(?:[0-9]+|[0-9]{1,3}(?:\\.[0-9]{3})+)(?:,[0-9]{1,"+(name==="value"?4:2)+"})?"} defaultValue={name==="name"?value:value===""||value==null?"":new Intl.NumberFormat("es-CO",{maximumFractionDigits:4,useGrouping:true}).format(Number(value))}/></Field>;
  const named=(table:string,id:number)=>db[table].find(x=>x.id===id)?.name||"";
  const description=(r:Entry):string=>r.name || (kind==="overrides"?named("products",r.product)+" · "+named("toppings",r.topping):kind==="recipes"?variantName(r.variant)+" · versión "+r.version:variantName(r.id));
  function variantName(id:number){const v=db.variants.find(x=>x.id===id);return v?named("products",v.product)+" · "+named("flavors",v.flavor):""}
  const relation=(label:string,name:string,table:string)=>options(label,name,db[table].map(x=>[x.id,x.name||variantName(x.id)]),name==="variant"&&variantId!==undefined?variantId:row[name]);
  function choose(value:string){
    select(value);
    const r=rows[Number(value)];
    setLines(kind==="recipes" && value!=="" ? db.ingredients.filter(x=>x.recipe===r.id).map(x=>({...x,price:x.price/100})):[freshIngredient()]);
  }
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=e.currentTarget;
    const data:Entry={};
    new FormData(form).forEach((v,k)=>data[k]=v);
    for(const k of ["product","flavor","variant","topping"]) if(k in data)data[k]=Number(data[k]);
    if(["products","flavors","toppings"].includes(kind)&&row.id)data.id=row.id;
    if(["products","flavors","variants","toppings"].includes(kind))data.active=data.active==="on";
    for(const key of ["cost","manual","labor","indirect","value"]) if(data[key])data[key]=data[key].replaceAll(".","").replace(",",".");
    if(kind==="recipes"){
      data.ingredients=lines.map(({name,qty,used,bought,price})=>({name,qty,used,bought,price:String(price)}));
      if(!data.manual)delete data.manual;
    }
    if(kind==="overrides"){data.available=data.available==="on";if(!data.cost)delete data.cost}
    if(row.active && data.active===false && !window.confirm("¿Desactivar este registro?"))return;
    setFeedback("");
    if(await save(kind,data,after)){form.reset();choose("");setFeedback("Cambios guardados.")}else setFeedback("No se guardó el cambio. Cierra el diálogo para consultar el mensaje de validación, o corrige los campos y vuelve a intentar.")
  }
  return <section className="card stack live-editor"><h2>{kind==="recipes"?"Composición de la receta":collections[kind]}</h2>
    {kind!=="markup"&&variantId===undefined&&<Field label="Registro"><select value={selected} onChange={e=>choose(e.target.value)}><option value="">Nuevo registro</option>{rows.map((r,i)=><option key={i} value={i}>{description(r)}{r.active===0?" · Inactivo":""}</option>)}</select></Field>}
    <form className="stack" key={selected} onSubmit={submit}>
    {["products","flavors","toppings"].includes(kind)&&input("Nombre","name")}
    {kind==="products"&&options("Unidad comercial","unit",["unidad","docena","evento"].map(x=>[x,x]))}
    {kind==="toppings"&&input("Costo universal ($)","cost",(row.cost??0)/100)}
    {["variants","overrides"].includes(kind)&&relation("Producto","product","products")}
    {kind==="variants"&&relation("Sabor","flavor","flavors")}
    {kind==="overrides"&&<>{relation("Topping","topping","toppings")}{input("Costo personalizado ($), vacío para heredar","cost",row.cost==null?"":row.cost/100,false)}<label><input type="checkbox" name="available" defaultChecked={row.available!==0}/> Compatible</label></>}
    {["products","flavors","variants","toppings"].includes(kind)&&<label><input type="checkbox" name="active" defaultChecked={row.active!==0}/> Activo</label>}
    {kind==="recipes"&&<>{variantId===undefined?relation("Variante","variant","variants"):<input type="hidden" name="variant" value={variantId}/>}
      <div className="card-head"><div><h2>Ingredientes</h2><p>{lines.length} ingredientes por unidad comercial.</p></div><Btn icon="plus" onClick={()=>setLines([...lines,freshIngredient()])}>Agregar ingrediente</Btn></div>
      <div className="ingredient-scroll" role="region" aria-label="Tabla de ingredientes" tabIndex={0}><table className="ingredient-table"><thead><tr>{["Ingrediente","Cantidad","Uso","Precio compra (COP)","Compra","Costo guardado","Acciones"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
      {lines.map((line,i)=><tr key={i}>{["name","qty","used","price","bought"].map(k=>{
        const change=(v:string)=>setLines(lines.map((item,j)=>j===i?{...item,[k]:v,cost:undefined}:item));
        const label=({name:"Ingrediente",qty:"Cantidad",used:"Unidad de uso",price:"Precio de compra",bought:"Unidad de compra"} as Record<string,string>)[k]+" · fila "+(i+1);
        return <td key={k}>{["used","bought"].includes(k)?<select aria-label={label} value={line[k]} onChange={e=>change(e.target.value)}>{["g","kg","ml","L","und"].map(u=><option key={u}>{u}</option>)}</select>:k==="name"?<input aria-label={label} required value={line[k]} onChange={e=>change(e.target.value)}/>:<DecimalInput aria-label={label} required value={String(line[k])} precision={k==="price"?2:12} change={change}/>}</td>
      })}<td>{line.cost==null?"—":money(line.cost)}</td><td><Btn aria-label={"Quitar ingrediente "+(i+1)} icon="trash" disabled={lines.length===1} onClick={()=>setLines(lines.filter((_,j)=>j!==i))}/></td></tr>)}</tbody></table></div>
      <h2>Costos adicionales y precio</h2><div className="fields">{input("Mano de obra ($)","labor",(row.labor??0)/100)}{input("Gastos indirectos ($)","indirect",(row.indirect??0)/100)}{input("Precio manual ($), vacío para automático","manual",row.manual==null?"":row.manual/100,false)}</div>
      {row.id&&<div className="backup-info"><small>Última versión guardada · calculada por el motor</small><b>Costo base {money(row.base)}</b><b>Precio sugerido {money(row.suggested)}</b>{row.manual!=null&&<b>Precio manual {money(row.manual)}</b>}</div>}<small>Los importes de la receta editada se calculan en el backend al guardar. Los pedidos históricos no cambian.</small></>}
    {kind==="markup"&&input("Recargo (%)","value",db.settings.find(r=>r.key==="markup")?.value??"35")}
    {feedback&&<p role="status">{feedback}</p>}<div className="actions"><Btn kind="primary" type="submit" icon="check">Guardar</Btn></div></form></section>
}
function VariantList({db,edit,create}:{db:Record<string,Entry[]>;edit:(id:number)=>void;create:()=>void}){
 const [query,setQuery]=useState(""),[filter,setFilter]=useState("Activos");
 const indexed=React.useMemo(()=>{
   const products=new Map(db.products.map(p=>[p.id,p])),flavors=new Map(db.flavors.map(f=>[f.id,f])),recipes=new Map<number,Entry>();
   for(const r of db.recipes){if(!recipes.has(r.variant)||recipes.get(r.variant)!.version<r.version)recipes.set(r.variant,r)}
   return db.variants.map(v=>{const p=products.get(v.product)!,f=flavors.get(v.flavor)!;return {id:v.id,name:p.name,flavor:f.name,unit:p.unit,active:v.active&&p.active&&f.active,recipe:recipes.get(v.id)}})
 },[db]);
 const rows=indexed.filter(v=>(v.name+" "+v.flavor).toLocaleLowerCase().includes(query.toLocaleLowerCase()) &&
   (filter==="Todos" || Boolean(v.active)===(filter==="Activos")));
 return <section className="card"><div className="filters"><Search label="Buscar producto o sabor" value={query} set={setQuery}/><select aria-label="Disponibilidad" value={filter} onChange={e=>setFilter(e.target.value)}>{["Activos","Inactivos","Todos"].map(n=><option key={n}>{n}</option>)}</select></div><div className="table-scroll"><table><thead><tr>{["Producto y sabor","Unidad","Costo base","Precio base","Estado","Receta"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(v=><tr key={v.id}><td><b>{v.name}</b><small>{v.flavor}</small></td><td>{v.unit}</td><td>{v.recipe?money(v.recipe.base):"Sin receta"}</td><td>{v.recipe?money(v.recipe.manual??v.recipe.suggested):"Sin receta"}</td><td>{v.active?"Activo":"Inactivo"}</td><td><button className="link" onClick={()=>edit(v.id)}>{v.recipe?"Editar receta":"Crear receta"} <Icon name="right" size={14}/></button></td></tr>)}</tbody></table></div>{!rows.length&&<Empty title="Sin variantes para mostrar"><Btn onClick={create}>Registrar producto</Btn></Empty>}</section>
}
function CatalogWorkspace({db,save}:{db:Record<string,Entry[]>;save:CatalogSave}){
 const [tab,setTab]=useState("Productos y recetas"),[view,setView]=useState<number|"new"|null>(null),[manage,setManage]=useState("");
 const edit=(id:number)=>{setView(id);setManage("")};
 const current=typeof view==="number"?db.variants.find(v=>v.id===view):undefined;
 const recipe=current?db.recipes.filter(r=>r.variant===current.id).sort((a,b)=>b.version-a.version)[0]:undefined;
 const name=current?db.products.find(p=>p.id===current.product)?.name+" · "+db.flavors.find(f=>f.id===current.flavor)?.name:"";
 if(view!==null)return <>
  <button className="link back" onClick={()=>setView(null)}><Icon name="back"/> Productos</button>
  <Heading title={view==="new"?"Nueva variante":recipe?"Editar receta":"Crear receta"} desc={view==="new"?"Selecciona o registra un producto y un sabor.":name}/>
  {view==="new"?<div className="stack"><section className="card stack"><h2>Producto y sabor</h2><p>Registra los nombres que falten antes de crear la variante.</p><div className="actions"><Btn icon="plus" onClick={()=>setManage("products")}>Registrar producto</Btn><Btn icon="plus" onClick={()=>setManage("flavors")}>Registrar sabor</Btn></div></section>{db.products.length>0&&db.flavors.length>0?<Editor key="new-variant" kind="variants" db={db} save={save} after={r=>edit(r.id)}/>:<section className="card"><Empty title="Faltan productos o sabores">Registra al menos uno de cada tipo.</Empty></section>}</div>:<div className="work-grid"><div className="stack"><section className="card stack"><h2>Producto y sabor</h2><div className="fields live-identity"><div><small>Producto</small><b>{db.products.find(p=>p.id===current?.product)?.name}</b></div><div><small>Sabor</small><b>{db.flavors.find(f=>f.id===current?.flavor)?.name}</b></div></div><div className="actions"><Btn onClick={()=>setManage("products")}>Gestionar productos</Btn><Btn onClick={()=>setManage("flavors")}>Gestionar sabores</Btn><Btn onClick={()=>setManage("variants")}>Estado de variante</Btn></div></section><Editor key={"recipe-"+view+"-"+(recipe?.id??0)} kind="recipes" db={db} save={save} variantId={Number(view)} initialId={recipe?.id}/></div><aside className="card summary"><h2>Resumen de receta</h2>{recipe?<><div className="balance"><span>Precio base guardado</span><strong>{money(recipe.manual??recipe.suggested)}</strong></div><div className="line-between"><span>Costo base</span><b>{money(recipe.base)}</b></div><div className="line-between"><span>Precio sugerido</span><b>{money(recipe.suggested)}</b></div><small>Versión {recipe.version} · valores del backend</small>{recipe.manual!=null&&recipe.manual<recipe.base&&<p role="alert">Advertencia: el precio manual está por debajo del costo.</p>}</>:<Empty title="Sin receta guardada">El motor calculará el precio al guardar.</Empty>}<small>Los cambios se aplican a operaciones nuevas.</small></aside></div>}
  {manage&&<Modal title={collections[manage]} close={()=>setManage("")}><Editor key={manage} kind={manage} db={db} save={save} initialId={manage==="variants"?current?.id:undefined}/></Modal>}
 </>;
 return <><Heading title="Productos" desc="Recetas por variante, precios y toppings del negocio.">{tab==="Productos y recetas"?<Btn kind="primary" icon="plus" onClick={()=>setView("new")}>Nueva variante</Btn>:<Btn kind="primary" icon="plus" onClick={()=>setManage("toppings")}>Nuevo topping</Btn>}</Heading>
 <Tabs names={["Productos y recetas","Toppings"]} current={tab} set={setTab}/>
 {tab==="Productos y recetas"?<><VariantList db={db} edit={edit} create={()=>setView("new")}/><div className="actions catalog-actions"><Btn icon="settings" onClick={()=>setManage("products")}>Gestionar productos</Btn><Btn onClick={()=>setManage("flavors")}>Sabores</Btn><Btn onClick={()=>setManage("variants")}>Variantes</Btn><Btn onClick={()=>setManage("markup")}>Recargo</Btn></div></>:<div className="catalog-grid"><section className="card stack"><h2>Toppings universales</h2><p>Costos aplicables a productos sin excepción.</p>{db.toppings.length?db.toppings.map(t=><div className="line-between" key={t.id}><div><b>{t.name}</b><small>{t.active?"Activo":"Inactivo"}</small></div><b>{money(t.cost)}</b><button className="link" onClick={()=>setManage("toppings:"+t.id)}>Editar</button></div>):<Empty title="Sin toppings registrados"/>}</section><section className="card stack"><div className="card-head"><div><h2>Excepciones por producto</h2><p>Si no existe excepción, se aplica el costo universal.</p></div><Btn icon="plus" onClick={()=>setManage("overrides")}>Gestionar excepciones</Btn></div>{db.overrides.length?db.overrides.map((r,i)=><div className="line-between" key={i}><div><b>{db.products.find(p=>p.id===r.product)?.name}</b><small>{db.toppings.find(t=>t.id===r.topping)?.name}</small></div><span>{r.available?(r.cost==null?"Universal":money(r.cost)):"No disponible"}</span></div>):<Empty title="Sin excepciones">Todos los toppings activos heredan el costo universal.</Empty>}</section></div>}
 {manage&&<Modal title={collections[manage.split(":")[0]]} close={()=>setManage("")}><Editor key={manage} kind={manage.split(":")[0]} db={db} save={save} initialId={manage.includes(":")?Number(manage.split(":")[1]):undefined}/></Modal>}</>;
}
function BusinessSettings({db,prefs,finish}:{db:Record<string,Entry[]>;prefs:Entry;finish:(data:Entry)=>void}){
 const [step,move]=useState(0),[theme,change]=useState<Theme>(prefs.theme),[s,set]=useState<Settings>({
   name:prefs.business_name,contact:prefs.contact,markup:db.settings.find(x=>x.key==="markup")?.value??"35",
   methods:db.payment_methods.filter(x=>x.active).map(x=>x.name),backup:""
 });
 const labels=["Tu repostería","Precios y pagos","Apariencia","Copias y apertura"];
 return <div className="wizard"><div className="wizard-brand"><div className="wizard-seal"><img src="__MARCA__" alt="La Magia de Milú"/></div><div><span className="eyebrow">LA MAGIA DE MILÚ</span><h1>Un hechizo dulce</h1><p>{prefs.setup_completed==="true"?"Preferencias":"Configuración inicial de tu repostería"}</p></div></div>
 <div className="wizard-body"><div className="wizard-steps">{labels.map((n,i)=><span key={n} className={i<=step?"done":""}><i/>{n}</span>)}</div>
 <form className="stack" onSubmit={e=>{e.preventDefault();if(step<3)move(step+1);else finish({preferences:{theme,business_name:s.name,contact:s.contact,setup_completed:"true"},markup:s.markup,methods:s.methods})}}>
 <div><span className="eyebrow">Paso {step+1} de 4</span><h2>{labels[step]}</h2></div>{step<3?<ConfigFields step={step} s={s} set={set} theme={theme} change={v=>{change(v);document.documentElement.dataset.theme=v}}/>:<section className="stack"><p>Las copias locales se conservan automáticamente: siete diarias y cuatro semanales. Puedes elegir una carpeta externa ahora o más adelante en Ajustes.</p><FileAction purpose="folder" label="Elegir carpeta externa (opcional)"/><small>La aplicación comenzará con un catálogo vacío. No se crearán pedidos ficticios.</small></section>}
 <div className="wizard-actions">{step>0&&<Btn onClick={()=>move(step-1)}>Atrás</Btn>}<Btn kind="primary" type="submit">{step===3?"Abrir Milú Manager":"Continuar"}</Btn></div></form></div></div>
}
function SettingsLive({db,prefs,save}:{db:Record<string,Entry[]>;prefs:Entry;save:CatalogSave}){
 const [s,set]=useState<Settings>({name:prefs.business_name,contact:prefs.contact,markup:db.settings.find(x=>x.key==="markup")?.value??"35",methods:db.payment_methods.filter(x=>x.active).map(x=>x.name),backup:""});
 const theme:Theme=prefs.theme;
 const change=(v:Theme)=>{void save("settings",{theme:v})};
 return <><Heading title="Ajustes" desc="Preferencias y respaldos de tu repostería."/><div className="settings-grid"><div className="stack"><form className="stack" onSubmit={e=>{e.preventDefault();void save("workspace_settings",{preferences:{theme,business_name:s.name,contact:s.contact,setup_completed:"true"},markup:s.markup,methods:s.methods})}}>{["Información del negocio","Precios y métodos de pago"].map((title,i)=><section className="card stack" key={title}><h2>{title}</h2><ConfigFields step={i} s={s} set={set} theme={theme} change={change}/></section>)}<div className="actions"><Btn kind="primary" type="submit" icon="check">Guardar preferencias</Btn></div></form><BackupPanel/></div><div className="stack"><section className="card stack"><h2>Apariencia</h2><Appearance theme={theme} change={change}/></section><section className="card stack"><h2>Milú Manager</h2><p>La Magia de Milú · Un hechizo dulce</p><small>Aplicación local · Datos guardados en SQLite. Los archivos de Excel son informes, no respaldos.</small></section></div></div></>;
}
function Workspace({secret}:{secret:string}){
 const [db,setDb]=useState<Record<string,Entry[]>|null>(null),[prefs,setPrefs]=useState<Entry>({}),[page,go]=useState("Inicio"),[msg,message]=useState("Conectando al servicio local…"),[busy,lock]=useState(false);
 const [target,setTarget]=useState<number|"new"|undefined>();
 const [collapsed,collapse]=useState(false); const main=useRef<HTMLElement>(null);
 React.useLayoutEffect(()=>{if(main.current){main.current.scrollTop=0;main.current.focus({preventScroll:true})}document.title=page+" · Milú Manager"},[page,target]);
 function navigate(p:string,t?:number|"new"){setTarget(t);go(p);message("")}
 async function load(){try{
 if(!miluCsrf)miluCsrf=(await miluRequest("session",{},secret)).csrf;
 const [p,c]=await Promise.all([miluRequest("settings"),miluRequest("catalog/workspace")]);
 setPrefs(p);document.documentElement.dataset.theme=p.theme;setDb(c);if(p.setup_completed!=="true")go("Ajustes");message("");
 }catch(e){message((e as Error).message)}}
 React.useEffect(()=>{void load()},[]);
 async function save(action:string,data:Entry,after?:(result:Entry)=>void){lock(true);try{
 const result=await miluRequest("commands/"+action,data);
 if(action==="workspace_settings"){setPrefs(result);document.documentElement.dataset.theme=result.theme}
 if(action==="settings"){setPrefs(result);document.documentElement.dataset.theme=result.theme}
 else {
   try { setDb(await miluRequest("catalog/workspace")); }
   catch {setDb(null);message("Se guardó el cambio. Reconecta para actualizar el catálogo.");return true}
 }
 after?.(result);message(action==="recipes"?"Receta guardada. Costo base "+money(result.base)+" · Precio sugerido "+money(result.suggested)+(result.below_cost?" · Advertencia: el precio manual está por debajo del costo.":""):"Cambios guardados.");return true
 }catch(e){message((e as Error).message);return false}finally{lock(false)}}
 const themeButton=<Btn kind="icon-only" icon={prefs.theme==="oscuro"?"sun":"moon"} aria-label="Cambiar tema" title="Cambiar tema" disabled={busy||!db} onClick={()=>void save("settings",{theme:prefs.theme==="oscuro"?"claro":"oscuro"})}/>;
 if(db&&prefs.setup_completed!=="true")return <div className="first-run"><div className="first-bar"><span><Icon name="spark"/> Milú Manager</span></div><fieldset disabled={busy}><BusinessSettings db={db} prefs={prefs} finish={async data=>{if(await save("workspace_settings",data))go("Inicio")}}/></fieldset>{msg&&<p role="status" className="live-notice">{msg}</p>}</div>;
 return <div className={"shell live-shell "+(collapsed?"collapsed":"")}><a className="skip" href="#contenido">Saltar al contenido</a><aside className="rail"><div className="rail-brand"><div className="brand-seal"><img src="__SELLO__" alt=""/></div><div><b>Milú <em>Manager</em></b><small>Un hechizo dulce</small></div></div><div className="rail-divider"/><nav aria-label="Navegación principal">{["Inicio","Pedidos","Productos","Finanzas","Ajustes"].map((p,i)=><button disabled={!db||busy} className={page===p?"active":""} aria-current={page===p?"page":undefined} title={p} aria-label={p} key={p} onClick={()=>navigate(p)}><Icon name={["home","bag","cake","chart","settings"][i]} size={20}/><span>{p}</span>{page===p&&<i/>}</button>)}</nav><div className="rail-end"><div className="demo-indicator"><span className="demo-icon"><Icon name="shield"/></span><div><b>Modo local</b><small>SQLite · sin Internet</small></div></div><button className="rail-toggle" aria-label={collapsed?"Expandir menú":"Contraer menú"} onClick={()=>collapse(!collapsed)}><Icon name="panel" size={16}/><span>Contraer menú</span></button></div></aside><div className="workspace"><header className="toolbar"><div className="crumb"><Icon name="store" size={17}/><span>Mi repostería</span><Icon name="right" size={13}/><b>{page}</b></div><div className="toolbar-right"><span className="demo-tag"><i/>Local</span><span className="today"><Icon name="calendar" size={15}/>{new Intl.DateTimeFormat("es-CO",{dateStyle:"long",timeZone:"America/Bogota"}).format(new Date())}</span>{themeButton}</div></header><main id="contenido" tabIndex={-1} ref={main}><div className="content">{msg&&<div className="live-notice" role="status">{msg}<Btn kind="icon-only" icon="close" aria-label="Cerrar aviso" onClick={()=>message("")}/></div>}{!db?<Btn onClick={load}>Reintentar conexión</Btn>:<fieldset className="live-body" disabled={busy}>{page==="Inicio"||page==="Finanzas"?<ReportsWorkspace key={page} home={page==="Inicio"} name={prefs.business_name} hasProducts={db.recipes.some(r=>db.variants.some(v=>v.id===r.variant&&v.active&&db.products.some(p=>p.id===v.product&&p.active)&&db.flavors.some(f=>f.id===v.flavor&&f.active)))} go={navigate}/>:page==="Pedidos"?<OrdersWorkspace key={String(target)} db={db} initial={target}/>:page==="Productos"?<CatalogWorkspace db={db} save={save}/>:<SettingsLive db={db} prefs={prefs} save={save}/>}</fieldset>}</div></main></div></div>
}
Object.assign(window,{iniciarMilu:(secret:string)=>ReactDOM.render(<Workspace secret={secret}/>,document.getElementById("root")!)});
