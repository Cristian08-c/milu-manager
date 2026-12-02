type CatalogData = Record<string, Entry[]>;
type Intent = { key: string; action: string; body: Entry };
const actionNames: Record<string, string> = {
  create: "Registrar pedido",
  edit: "Guardar edición",
  pay: "Registrar abono",
  state: "Cambiar estado",
  deliver: "Confirmar entrega",
  cancel: "Cancelar pedido",
};
const bogotaDate = (instant: string) =>
  new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(instant));
function IsoField({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
}) {
  // El formulario conserva el texto parcial mientras se escribe.
  return (
    <Field label={label}>
      <input
        placeholder="DD/MM/AAAA"
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </Field>
  );
}
function isoDate(text: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!m) throw Error("Escribe la fecha como DD/MM/AAAA.");
  return m[3] + "-" + m[2] + "-" + m[1];
}
function Methods({
  db,
  value,
  change,
}: {
  db: CatalogData;
  value: string;
  change: (s: string) => void;
}) {
  return (
    <Field label="Método de pago">
      <select value={value} onChange={(e) => change(e.target.value)}>
        <option value="">Seleccionar</option>
        {db.payment_methods
          .filter((m) => m.active)
          .map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
      </select>
    </Field>
  );
}
function OrderList({
  open,
  create,
}: {
  open: (id: number) => void;
  create: () => void;
}) {
  const [q, search] = useState(""),
    [page, paginate] = useState(1),
    [state, setState] = useState("Todos"),
    [sort, order] = useState("recent");
  const [when, period] = useState("Todas las fechas");
  const [from, start] = useState(""),
    [to, end] = useState(""),
    [result, setResult] = useState<Entry | null>(null),
    [error, fail] = useState(""),
    [attempt, retry] = useState(0);
  React.useEffect(() => {
    let active = true;
    async function read() {
      try {
        const states: Record<string, string> = {
          Todos: "all",
          Activos: "active",
          Entregados: "delivered",
          Cancelados: "cancelled",
        };
        const params = new URLSearchParams({
          q,
          state: states[state],
          sort,
          page: String(page),
          size: "8",
        });
        if (when === "Hoy" || when === "Este mes") {
          const today = isoDate(bogotaDate(new Date().toISOString()));
          const month = today.slice(0, 7);
          const last = new Date(
            Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0),
          ).getUTCDate();
          params.set("scheduled_from", when === "Hoy" ? today : month + "-01");
          params.set(
            "scheduled_to",
            when === "Hoy" ? today : month + "-" + last,
          );
        }
        if (when === "Rango de fechas" && from)
          params.set("scheduled_from", isoDate(from));
        if (when === "Rango de fechas" && to)
          params.set("scheduled_to", isoDate(to));
        const data = await miluRequest("orders/search?" + params);
        if (active) {
          setResult(data);
          fail("");
        }
      } catch (e) {
        if (active) {
          fail((e as Error).message);
          setResult(null);
        }
      }
    }
    void read();
    return () => {
      active = false;
    };
  }, [q, page, state, sort, when, from, to, attempt]);
  return (
    <>
      <Heading
        title="Pedidos"
        desc="Consulta los pedidos y gestiona sus entregas y pagos."
      >
        <Btn kind="primary" icon="plus" onClick={create}>
          Nuevo pedido
        </Btn>
      </Heading>
      <section className="card">
        <div className="filters order-filters">
          <Search
            label="Buscar número, cliente o teléfono"
            value={q}
            set={(s) => {
              search(s);
              paginate(1);
            }}
          />
          <Field label="Entrega programada">
            <select
              value={when}
              onChange={(e) => {
                period(e.target.value);
                paginate(1);
              }}
            >
              {["Todas las fechas", "Hoy", "Este mes", "Rango de fechas"].map(
                (v) => (
                  <option key={v}>{v}</option>
                ),
              )}
            </select>
          </Field>
          {when === "Rango de fechas" && (
            <>
              <IsoField
                label="Desde"
                value={from}
                change={(s) => {
                  start(s);
                  paginate(1);
                }}
              />
              <IsoField
                label="Hasta"
                value={to}
                change={(s) => {
                  end(s);
                  paginate(1);
                }}
              />
            </>
          )}
          <Field label="Orden">
            <select
              value={sort}
              onChange={(e) => {
                order(e.target.value);
                paginate(1);
              }}
            >
              <option value="recent">Más recientes</option>
              <option value="scheduled">Entrega programada</option>
              <option value="balance">Mayor saldo</option>
            </select>
          </Field>
        </div>
        <Tabs
          names={["Todos", "Activos", "Entregados", "Cancelados"]}
          current={state}
          set={(s) => {
            setState(s);
            paginate(1);
          }}
        />
        {error ? (
          <p role="alert">
            {error} <Btn onClick={() => retry(attempt + 1)}>Reintentar</Btn>
          </p>
        ) : !result ? (
          <p>Cargando pedidos…</p>
        ) : (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Pedido",
                      "Cliente",
                      "Entrega",
                      "Estado operativo",
                      "Pago",
                      "Total",
                      "Saldo",
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((r: Entry) => (
                    <tr key={r.id}>
                      <td>
                        <button className="link" onClick={() => open(r.id)}>
                          {r.number}
                        </button>
                      </td>
                      <td>{r.client}</td>
                      <td>{dayLabel(r.scheduled)}</td>
                      <td>
                        <Pill state={r.state} />
                      </td>
                      <td>{r.financial}</td>
                      <td>{money(r.total)}</td>
                      <td>{money(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!result.total && <Empty title="Sin pedidos para esta búsqueda" />}
            <PageButtons page={page} count={result.total} set={paginate} />
          </>
        )}
      </section>
    </>
  );
}

type ConfirmOrder = (action: string, data: Entry) => Promise<void>;
let draftWrites: Promise<void> = Promise.resolve();
function OrderEditor({
  db,
  order,
  draft,
  back,
  execute,
}: {
  db: CatalogData;
  order: Entry | null;
  draft: Entry | null;
  back: () => void;
  execute: ConfirmOrder;
}) {
  const base = order ? { order: order.id, revision: order.revision } : {};
  const [form, setForm] = useState<Entry>(
    () =>
      draft?.payload ?? {
        client: order?.client ?? "",
        phone: order?.phone ?? "",
        notes: order?.notes ?? "",
        date: order ? dayLabel(order.scheduled) : "",
        lines:
          order?.lines.map((l: Entry) => ({
            id: l.id,
            qty: l.qty,
            toppings: l.toppings.map((t: Entry) => t.topping),
          })) ?? [],
        advance: "",
        method: "",
      },
  );
  const version = useRef(draft?.version ?? 0),
    [status, notice] = useState(draft ? "Borrador recuperado." : ""),
    [review, setReview] = useState<Entry | null>(null),
    [working, lock] = useState(false);
  const [variant, select] = useState(0),
    [qty, quantity] = useState("1"),
    [extras, choose] = useState<number[]>([]);
  const variants = db.variants
    .filter(
      (v) =>
        v.active &&
        db.products.some((p) => p.id === v.product && p.active) &&
        db.flavors.some((f) => f.id === v.flavor && f.active) &&
        db.recipes.some((r) => r.variant === v.id),
    )
    .map((v) => ({
      id: v.id,
      name: db.products.find((p) => p.id === v.product)!.name,
      flavor: db.flavors.find((f) => f.id === v.flavor)!.name,
      unit: db.products.find((p) => p.id === v.product)!.unit,
    }));
  const toppings = (vid: number) => {
    const product = db.variants.find((v) => v.id === vid)?.product;
    return db.toppings.flatMap((t) => {
      const rule = db.overrides.find((o) => o.product === product && o.topping === t.id);
      return t.active && (!rule || rule.available)
        ? [{ id: Number(t.id), name: String(t.name), cost: Number(rule?.cost ?? t.cost) }]
        : [];
    });
  };
  const rate = String(db.settings.find((r) => r.key === "markup")?.value ?? "35");
  const selectedVariant = variants.find((v) => v.id === variant);
  const selectedRecipe = db.recipes.filter((r) => r.variant === variant)
    .reduce<Entry | undefined>((latest, r) => !latest || r.version > latest.version ? r : latest, undefined);
  const choices = toppings(variant);
  const extraCost = sum(choices.filter((t) => extras.includes(t.id)).map((t) => t.cost));
  const unit = selectedRecipe
    ? selectedRecipe.manual != null
      ? selectedRecipe.manual + withMarkup(extraCost, rate)
      : withMarkup(selectedRecipe.base + extraCost, rate)
    : 0;
  const saved = useRef(form),
    latest = useRef(form);
  const fieldsRef = useRef<HTMLFieldSetElement>(null);
  const uncertainDraft = useRef<{ key: string; body: Entry } | null>(null);
  async function writeDraft(next: Entry) {
    // Reproduce primero cualquier escritura cuya respuesta se perdió.
    const persist = async (key: string, body: Entry) => {
      uncertainDraft.current = { key, body };
      try {
        const result = await miluRequest(
          "commands/draft",
          body,
          undefined,
          key,
        );
        version.current = result.version;
        saved.current = body.payload;
        uncertainDraft.current = null;
      } catch (e) {
        if (e instanceof MiluError && [409, 422].includes(e.status))
          uncertainDraft.current = null;
        throw e;
      }
    };
    const prior = uncertainDraft.current;
    if (prior) await persist(prior.key, prior.body);
    if (saved.current !== next)
      await persist(crypto.randomUUID(), {
        ...base,
        version: version.current,
        payload: next,
      });
  }
  const [estimate, showEstimate] = useState<Entry | null>(null),
    [quoteError, showQuoteError] = useState("");
  React.useEffect(() => {
    let active = true;
    showEstimate(null);
    showQuoteError("");
    if (form.lines?.length) {
      miluRequest("quote", { ...base, lines: form.lines })
        .then((r) => {
          if (active) showEstimate(r);
        })
        .catch((e) => {
          if (active) showQuoteError(e.message);
        });
    }
    return () => {
      active = false;
    };
  }, [form.lines]);
  function patch(part: Entry) {
    const next = { ...form, ...part };
    setForm(next);
    setReview(null);
    notice("Guardando borrador…");
    latest.current = next;
    draftWrites = draftWrites.then(async () => {
      if (latest.current !== next) return;
      try {
        await writeDraft(next);
        notice("Borrador guardado.");
      } catch (e) {
        notice((e as Error).message);
      }
    });
  }
  async function preview() {
    const invalid =
      fieldsRef.current?.querySelector<HTMLInputElement>("input:invalid");
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    lock(true);
    try {
      await draftWrites;
      if (saved.current !== form)
        throw Error("Reintenta guardar el borrador antes de confirmar.");
      const body: Entry = {
        ...base,
        client: form.client,
        phone: form.phone,
        notes: form.notes,
        scheduled: isoDate(form.date),
        lines: form.lines,
      };
      if (!body.client.trim()) throw Error("Escribe el nombre del cliente.");
      if (!order && form.advance) {
        if (!form.method) throw Error("Selecciona el método del anticipo.");
        body.advance = { amount: form.advance, method: Number(form.method) };
      }
      const quote = await miluRequest("quote", { ...base, lines: form.lines });
      setReview({
        quote,
        body: { ...body, quote: quote.quote, draft_version: version.current },
      });
    } catch (e) {
      notice((e as Error).message);
    } finally {
      lock(false);
    }
  }
  const incompatible =
    draft &&
    (!Array.isArray(form.lines) ||
      typeof form.date !== "string" ||
      !form.lines.every((l: Entry) => l && Array.isArray(l.toppings)));
  const stale =
    incompatible || (order && draft && order.revision !== draft.revision);
  if (stale)
    return (
      <section className="card">
        <p>
          {incompatible
            ? "Este borrador pertenece a un formulario anterior."
            : "La ficha cambió desde el último borrador de edición."}
        </p>
        <Btn
          onClick={async () => {
            try {
              await miluRequest("commands/discard", {
                ...(order ? { order: order.id } : {}),
                version: draft!.version,
              });
              back();
            } catch (e) {
              notice((e as Error).message);
            }
          }}
        >
          Descartar borrador desactualizado
        </Btn>
        <p role="status">{status}</p>
      </section>
    );
  return (
    <>
      <button className="link back" onClick={back}><Icon name="back" size={15}/> Pedidos</button>
      <Heading title={order ? "Editar " + order.number : "Nuevo pedido"} desc="Datos del cliente, productos, entrega y anticipo." />
      <p role="status">{status}</p>
      <fieldset ref={fieldsRef} disabled={working}>
        <div className="work-grid">
          <div className="stack"><section className="card">
            <h2>Datos del pedido</h2>
            <div className="fields">
              {[
                ["client", "Cliente"],
                ["phone", "Teléfono"],
                ["notes", "Notas"],
              ].map(([k, l]) => (
                <Field label={l} key={k}>
                  <input
                    value={form[k]}
                    onChange={(e) => patch({ [k]: e.target.value })}
                  />
                </Field>
              ))}
              <IsoField
                label="Entrega programada"
                value={form.date}
                change={(date) => patch({ date })}
              />
            </div>
            </section><section className="card stack">
            <h2>Agregar productos</h2>
            <div className="fields"><VariantPicker
              recipes={variants}
              selected={variants.find((v) => v.id === variant)}
              choose={(id) => {
                select(id);
                choose([]);
              }}
            />
            <Field label="Cantidad">
              <input
                type="number"
                min="1"
                step="1"
                value={qty}
                onChange={(e) => quantity(e.target.value)}
              />
            </Field></div>
            {selectedVariant && (
              <fieldset data-testid="toppings-nuevos">
                <legend>Toppings opcionales</legend>
                <div className="checks">
                  {choices.map((t) => (
                    <label key={t.id}>
                      <input
                        type="checkbox"
                        aria-label={t.name}
                        checked={extras.includes(t.id)}
                        onChange={(e) => choose(e.target.checked ? [...extras, t.id] : extras.filter((id) => id !== t.id))}
                      />
                      {t.name} <small>+{money(withMarkup(t.cost, rate))}</small>
                    </label>
                  ))}
                  {!choices.length && <small>No hay toppings disponibles para este producto.</small>}
                </div>
              </fieldset>
            )}
            <div className="row">
              {selectedVariant && <div><small>Precio unitario estimado</small><br/><strong data-testid="precio-unitario-nuevo" aria-live="polite">{money(unit)} / {selectedVariant.unit}</strong></div>}
              <Btn
                icon="plus"
                disabled={
                  !variant || !selectedRecipe || unit <= 0 ||
                  !Number.isSafeInteger(Number(qty)) ||
                  Number(qty) < 1
                }
                onClick={() => {
                  patch({
                    lines: [...form.lines, { variant, qty: Number(qty), toppings: extras }],
                  });
                  select(0);
                  choose([]);
                  quantity("1");
                }}
              >Agregar línea</Btn>
            </div>
            </section><section className="card stack"><h2>Líneas del pedido</h2>{!form.lines.length&&<Empty title="Aún no hay productos en el pedido"/>}
            {form.lines.map((l: Entry, i: number) => {
              const old = order?.lines.find((x: Entry) => x.id === l.id),
                vid = old?.variant ?? l.variant,
                v = variants.find((x) => x.id === vid);
              const update = (values: Entry) =>
                patch({
                  lines: form.lines.map((x: Entry, j: number) =>
                    i === j ? { ...x, ...values } : x,
                  ),
                });
              const choices = new Map<number, {name: string; cost: number}>();
              toppings(vid).forEach((t) => choices.set(t.id, t));
              old?.toppings.forEach((t: Entry) =>
                choices.set(t.topping, {name: t.name, cost: t.cost}),
              );
              return (
                <div className="card stack" key={i}>
                  <b>
                    {old?.product_name ?? v?.name} ·{" "}
                    {old?.flavor_name ?? v?.flavor}
                  </b>
                  {estimate?.lines?.[i]&&<small>Precio unitario cotizado: {money(estimate.lines[i].price)}</small>}
                  <Field label="Unidades">
                    <input
                      type="number"
                      min="1"
                      value={l.qty}
                      onChange={(e) => update({ qty: Number(e.target.value) })}
                    />
                  </Field>
                  <fieldset><legend>Toppings opcionales</legend><div className="checks">
                  {Array.from(choices).map(([id, t]) => (
                    <label key={id}>
                      <input
                        type="checkbox"
                        aria-label={t.name}
                        checked={l.toppings.includes(id)}
                        onChange={(e) =>
                          update({
                            toppings: e.target.checked
                              ? [...l.toppings, id]
                              : l.toppings.filter((t: number) => t !== id),
                          })
                        }
                      />
                      {t.name} <small>+{money(withMarkup(t.cost, String(old?.rate ?? rate)))}</small>
                    </label>
                  ))}
                  {!choices.size && <small>No hay toppings disponibles.</small>}
                  </div></fieldset>
                  <Btn
                    onClick={() =>
                      patch({
                        lines: form.lines.filter(
                          (_: Entry, j: number) => j !== i,
                        ),
                      })
                    }
                  >
                    Quitar línea
                  </Btn>
                </div>
              );
            })}
          </section></div>
          <aside className="card summary">
            <h2>Resumen del pedido</h2>
            {estimate && (
              <div className="balance">
                <span>Total cotizado</span>
                <strong>{money(estimate.total)}</strong>
              </div>
            )}
            {quoteError && <p role="alert">{quoteError}</p>}
            {!order && (
              <>
                <Field label="Anticipo (COP)">
                  <DecimalInput
                    value={form.advance}
                    change={(advance) => patch({ advance })}
                  />
                </Field>
                <Methods
                  db={db}
                  value={form.method}
                  change={(method) => patch({ method })}
                />
              </>
            )}
            <Btn kind="primary" onClick={preview}>
              Revisar cotización
            </Btn>
            <Btn onClick={() => patch({})}>Guardar borrador</Btn>
            <Btn
              onClick={async () => {
                if (!window.confirm("¿Descartar este borrador?")) return;
                lock(true);
                try {
                  await draftWrites;
                  if (version.current)
                    await miluRequest("commands/discard", {
                      ...(order ? { order: order.id } : {}),
                      version: version.current,
                    });
                  back();
                } catch (e) {
                  notice((e as Error).message);
                } finally {
                  lock(false);
                }
              }}
            >
              Descartar borrador
            </Btn>
          </aside>
        </div>
      </fieldset>
      {review && (
        <Modal
          title={order ? "Confirmar edición" : "Confirmar pedido"}
          close={() => setReview(null)}
        >
          <p>
            {form.client} · Entrega el {form.date}
          </p>
          {review.quote.lines.map((l: Entry, i: number) => (
            <p key={i}>
              {l.product_name} · {l.flavor_name} · {l.qty} × {money(l.price)}
            </p>
          ))}
          {order && (
            <p>
              Total anterior {money(order.total)} · Abonos registrados{" "}
              {money(order.paid)}
            </p>
          )}
          <p>
            Total <strong>{money(review.quote.total)}</strong>
          </p>
          {review.body.advance && (
            <p>Anticipo {formatMoney.format(Number(form.advance))} COP</p>
          )}
          <Btn
            kind="primary"
            onClick={() => {
              setReview(null);
              void execute(order ? "edit" : "create", review.body);
            }}
          >
            Confirmar
          </Btn>
        </Modal>
      )}
    </>
  );
}

function OrderSheet({
  o,
  db,
  back,
  edit,
  execute,
}: {
  o: Entry;
  db: CatalogData;
  back: () => void;
  edit: () => void;
  execute: ConfirmOrder;
}) {
  const [action, ask] = useState(""),
    [amount, setAmount] = useState(""),
    [method, setMethod] = useState(""),
    [state, setState] = useState(""),
    [refunded, refund] = useState(false);
  const active = !o.cancelled && !o.delivered;
  function open(a: string) {
    ask(a);
    setAmount("");
    setMethod("");
    setState(o.state);
    refund(false);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const body: Entry = { order: o.id, revision: o.revision };
    if (action === "pay")
      Object.assign(body, { amount, method: Number(method) });
    if (action === "state") body.state = state;
    if (action === "cancel") body.refunded = true;
    ask("");
    void execute(action, body);
  }
  return (
    <>
      <button className="link back" onClick={back}><Icon name="back" size={15}/> Pedidos</button>
      <Heading
        title={o.number}
        desc={o.client + " · Entrega programada el " + dayLabel(o.scheduled)}
      >
        <Pill state={o.state} />
        <span className="tag">{o.financial}</span>
      </Heading>
      <div className="work-grid">
        <div className="stack">
          <section className="card">
            <h2>Detalle del pedido</h2>
            {o.lines.map((l: Entry) => (
              <div key={l.id} className="line-between">
                <div>
                  <b>
                    {l.product_name} · {l.flavor_name}
                  </b>
                  <small>
                    {l.toppings.map((t: Entry) => t.name).join(", ") ||
                      "Sin topping"}
                  </small>
                </div>
                <strong>
                  {l.qty} × {money(l.price)} / {l.unit}
                </strong>
              </div>
            ))}
            {o.phone && <p>Teléfono {o.phone}</p>}
            {o.notes && <p>{o.notes}</p>}
            {o.delivered && <p>Entrega real · {bogotaDate(o.delivered)}</p>}
          </section>
          <section className="card">
            <h2>Historial financiero</h2>
            {!o.movements.length && <Empty title="Aún no hay abonos" />}
            {o.movements.map((m: Entry) => (
              <div className="line-between" key={m.id}>
                <div>
                  <b>
                    {m.amount < 0 ? "Devolución" : "Abono"} · {m.name}
                  </b>
                  <small>{bogotaDate(m.occurred)}</small>
                </div>
                <strong className={m.amount<0?"negative":""}>{money(m.amount)}</strong>
              </div>
            ))}
          </section>
          <section className="card">
            <h2>Historial de cambios</h2>
            {o.history.map((h: Entry) => (
              <details key={h.id}>
                <summary>
                  {bogotaDate(h.occurred)} · {actionNames[h.action]}
                </summary>
                {[h.before_json, h.after_json].map((json, i) => {
                  if (!json) return null;
                  const s = JSON.parse(json);
                  return (
                    <div key={i}><p>
                      {i ? "Después" : "Antes"} · {s.client} ·{" "}
                      {dayLabel(s.scheduled)} · {s.state} · Total{" "}
                      {money(s.total)} · Saldo {money(s.balance)}
                    </p>{s.phone&&<p>Teléfono {s.phone}</p>}{s.notes&&<p>Notas · {s.notes}</p>}
                    {s.lines.map((line:Entry)=><p key={line.id}>{line.product_name} · {line.flavor_name} · {line.qty} × {money(line.price)} / {line.unit}
                    {line.toppings.length>0&&" · "+line.toppings.map((t:Entry)=>t.name).join(", ")}</p>)}</div>
                  );
                })}
              </details>
            ))}
          </section>
        </div>
        <aside className="card summary">
          <h2>Gestión del pedido</h2>
          {[
            ["Total", o.total],
            ["Abonado neto", o.paid],
          ].map(([l, v]) => (
            <div className="line-between" key={l}>
              <span>{l}</span>
              <b>{money(v)}</b>
            </div>
          ))}
          <div className="balance"><span>Saldo</span><strong>{money(o.balance)}</strong></div>
          {o.balance > 0 && !o.cancelled && (
            <Btn kind="primary" onClick={() => open("pay")}>
              Registrar abono
            </Btn>
          )}
          {active && (
            <>
              <Btn onClick={edit}>Editar pedido</Btn>
              {["state", "deliver", "cancel"].map((a) => (
                <Btn key={a} onClick={() => open(a)}>
                  {actionNames[a]}
                </Btn>
              ))}
            </>
          )}
        </aside>
      </div>
      {action && (
        <Modal title={actionNames[action]} close={() => ask("")}>
          <form className="stack" onSubmit={submit}>
            <p>
              {o.number} · {o.client} · Saldo {money(o.balance)}
            </p>
            {action === "pay" && (
              <>
                <Field label="Importe (COP)">
                  <DecimalInput
                    required
                    positive
                    value={amount}
                    change={setAmount}
                  />
                </Field>
                <Methods db={db} value={method} change={setMethod} />
              </>
            )}
            {action === "state" && (
              <Field label="Estado operativo">
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                >
                  {["Pendiente", "En preparación", "Listo para entregar"].map(
                    (s) => (
                      <option key={s}>{s}</option>
                    ),
                  )}
                </select>
              </Field>
            )}
            {action === "deliver" && (
              <p>
                La venta se reconocerá en la fecha real de entrega. Saldo
                pendiente {money(o.balance)}.
              </p>
            )}
            {action === "cancel" && (
              <label>
                <input
                  type="checkbox"
                  checked={refunded}
                  onChange={(e) => refund(e.target.checked)}
                />
                {o.paid
                  ? "Confirmo que devolví " +
                    money(o.paid) +
                    " en su totalidad."
                  : "Confirmo la cancelación sin abonos."}
              </label>
            )}
            <Btn
              type="submit"
              kind="primary"
              disabled={
                (action === "cancel" && !refunded) ||
                (action === "pay" && (!amount || !method))
              }
            >
              Confirmar
            </Btn>
          </form>
        </Modal>
      )}
    </>
  );
}

function OrdersWorkspace({ db, initial }: { db: CatalogData; initial?:number|"new" }) {
  const [view, go] = useState("list"),
    [o, order] = useState<Entry | null>(null),
    [draft, setDraft] = useState<Entry | null>(null),
    [pending, setPending] = useState<Intent | null>(null),
    [busy, lock] = useState(true),
    [msg, say] = useState("");
  const running = useRef(false);
  async function sync() {
    const data = await miluRequest("intent");
    setPending(data.pending);
  }
  async function check() {
    lock(true);
    try {
      await sync();
      if(initial==="new")await editor(null);else if(initial)await show(initial);
      say("");
    } catch (e) {
      say((e as Error).message);
    } finally {
      lock(false);
    }
  }
  React.useEffect(() => {
    void check();
  }, []);
  async function show(id: number) {
    const sheet = await miluRequest("orders/" + id);
    order(sheet);
    go("detail");
  }
  async function navigate(fn: () => Promise<void>) {
    lock(true);
    try {
      await fn();
      say("");
    } catch (e) {
      say((e as Error).message);
    } finally {
      lock(false);
    }
  }
  async function editor(existing: Entry | null) {
    await draftWrites;
    const data = await miluRequest("drafts/" + (existing?.id ?? "nuevo"));
    order(existing);
    setDraft(data.draft);
    go("editor");
  }
  async function send(intent: Intent, reserve: boolean) {
    if (running.current) return;
    running.current = true;
    lock(true);
    say("");
    try {
      if (reserve) await miluRequest("intent", intent);
      setPending(intent);
      const receipt = await miluRequest(
        "commands/" + intent.action,
        intent.body,
        undefined,
        intent.key,
      );
      await miluRequest("intent/ack", { key: intent.key });
      setPending(null);
      go("list");
      say("Operación confirmada · " + receipt.number);
      try {
        await show(receipt.id);
      } catch {
        say(
          "Operación confirmada · " +
            receipt.number +
            ". Actualiza para consultar la ficha.",
        );
      }
    } catch (e) {
      say((e as Error).message);
      try {
        await sync();
      } catch {
        if (!pending) setPending(intent);
      }
    } finally {
      running.current = false;
      lock(false);
    }
  }
  const execute: ConfirmOrder = async (action, body) =>
    send({ action, body, key: crypto.randomUUID() }, true);
  return (
    <fieldset disabled={busy}>
      <p role="status">{busy ? "Consultando servicio local…" : msg}</p>
      {pending ? (
        <section className="card">
          <Heading title="Operación pendiente de verificar" />
          <p>
            {actionNames[pending.action]} ·{" "}
            {pending.body.order
              ? idText(pending.body.order)
              : pending.body.client}
            {pending.body.amount
              ? " · " + formatMoney.format(Number(pending.body.amount)) + " COP"
              : ""}
          </p>
          <p>
            El reintento usa la misma clave. Si ya devolviste dinero, verifica
            el registro antes de volver a entregarlo.
          </p>
          <Btn
            onClick={async () => {
              try {
                const latest = await miluRequest("intent");
                setPending(latest.pending);
                if (latest.pending) await send(latest.pending, false);
                else
                  say("Consulta la ficha para verificar el último movimiento.");
              } catch (e) {
                say((e as Error).message);
              }
            }}
          >
            Consultar y reintentar
          </Btn>
        </section>
      ) : view === "list" ? (
        <OrderList
          open={(id) => void navigate(() => show(id))}
          create={() => void navigate(() => editor(null))}
        />
      ) : view === "editor" ? (
        <OrderEditor
          db={db}
          order={o}
          draft={draft}
          back={() => go("list")}
          execute={execute}
        />
      ) : (
        o && (
          <OrderSheet
            key={o.id + "-" + o.revision}
            o={o}
            db={db}
            back={() => go("list")}
            edit={() => void navigate(() => editor(o))}
            execute={execute}
          />
        )
      )}
      {msg && !pending && (
        <Btn
          onClick={() =>
            navigate(async () => {
              await sync();
              if (o && view !== "list") await show(o.id);
            })
          }
        >
          Actualizar ficha y operación
        </Btn>
      )}
    </fieldset>
  );
}
