function Orders({
  orders,
  go,
  hasDraft,
}: {
  orders: Order[];
  go: Navigate;
  hasDraft: boolean;
}) {
  const [q, search] = useState(""),
    [state, set] = useState("Todos"),
    [when, setWhen] = useState("Todas las fechas"),
    [from, setFrom] = useState(""),
    [until, setUntil] = useState(""),
    [sort, setSort] = useState("Más recientes"),
    [page, paginate] = useState(1);
  const found = orders
    .filter(
      (o) =>
        (state === "Todos" ||
          (state === "Activos"
            ? active(o)
            : state === "Entregados"
              ? o.state === "Entregado"
              : o.state === "Cancelado")) &&
        (when === "Todas las fechas" ||
          (when === "Hoy" && o.date === TODAY) ||
          (when === "Este mes" && o.date.startsWith(TODAY.slice(0, 7))) ||
          (when === "Rango de fechas" &&
            (!from || o.date >= from) &&
            (!until || o.date <= until))) &&
        [o.client, idText(o.id), o.phone]
          .join(" ")
          .toLocaleLowerCase()
          .includes(q.toLocaleLowerCase()),
    )
    .sort((a, b) => {
      if (sort === "Entrega más próxima")
        return a.date.localeCompare(b.date) || a.id - b.id;
      if (sort === "Mayor saldo") return balance(b) - balance(a) || b.id - a.id;
      return b.id - a.id;
    });
  return (
    <>
      <Heading
        title="Pedidos"
        desc="Consulta las entregas y gestiona cada pedido desde su ficha."
      >
        <Btn kind="primary" icon="plus" onClick={() => go("nuevo")}>
          {hasDraft ? "Continuar borrador" : "Nuevo pedido"}
        </Btn>
      </Heading>
      <section className="card">
        <div className="filters order-filters">
          <Search
            value={q}
            set={(v) => {
              search(v);
              paginate(1);
            }}
            label="Buscar número, cliente o teléfono"
          />
          <Field label="Entrega programada">
            <select
              value={when}
              onChange={(e) => {
                setWhen(e.target.value);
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
              <Field label="Desde">
                <DateInput
                  value={from}
                  change={(v) => {
                    setFrom(v);
                    paginate(1);
                  }}
                />
              </Field>
              <Field label="Hasta">
                <DateInput
                  value={until}
                  change={(v) => {
                    setUntil(v);
                    paginate(1);
                  }}
                />
              </Field>
            </>
          )}
          <Field label="Ordenar por">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                paginate(1);
              }}
            >
              {["Más recientes", "Entrega más próxima", "Mayor saldo"].map(
                (v) => (
                  <option key={v}>{v}</option>
                ),
              )}
            </select>
          </Field>
        </div>
        {when === "Rango de fechas" && from && until && until < from && (
          <p role="alert" className="error">
            La fecha final debe ser igual o posterior a la inicial.
          </p>
        )}
        <Tabs
          names={["Todos", "Activos", "Entregados", "Cancelados"]}
          current={state}
          set={(v) => {
            set(v);
            paginate(1);
          }}
        />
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
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {found.slice((page - 1) * 8, page * 8).map((o) => (
                <tr key={o.id}>
                  <td>
                    <button className="link" onClick={() => go("ficha", o.id)}>
                      {idText(o.id)}
                    </button>
                  </td>
                  <td>{o.client}</td>
                  <td>{dayLabel(o.date)}</td>
                  <td>
                    <Pill state={o.state} />
                  </td>
                  <td>{paymentStatus(o)}</td>
                  <td>{money(total(o))}</td>
                  <td>{money(balance(o))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!found.length && <Empty title="Sin pedidos para esta búsqueda" />}
        <PageButtons page={page} set={paginate} count={found.length} />
      </section>
    </>
  );
}
type Draft = {
  client: string;
  phone: string;
  date: string;
  notes: string;
  lines: Line[];
  advance: string;
  method: string;
  variant: number;
  qty: string;
  extras: number[];
};
function newDraft(o?: Order): Draft {
  return {
    client: o?.client || "",
    phone: o?.phone || "",
    date: o?.date || TODAY,
    notes: o?.notes || "",
    lines: o?.lines.map((l) => ({ ...l })) || [],
    advance: "",
    method: "",
    variant: 0,
    qty: "1",
    extras: [],
  };
}
function effective(t: Topping, p: string) {
  const rule = t.rules[p];
  return !t.active || rule?.available === false ? 0 : (rule?.cost ?? t.cost);
}
function FormOrder({
  original,
  recipes,
  toppings,
  settings,
  go,
  save,
  drafts,
}: {
  original?: Order;
  recipes: Recipe[];
  toppings: Topping[];
  settings: Settings;
  go: Navigate;
  save: (d: Draft, o?: Order) => void;
  drafts: Record<string, Draft>;
}) {
  const key = String(original?.id || "nuevo");
  const [d, setD] = useState<Draft>(() => drafts[key] || newDraft(original)),
    [draftStatus, setDraftStatus] = useState(
      drafts[key] ? "Borrador recuperado" : "Sin cambios",
    ),
    [error, fail] = useState(""),
    [review, setReview] = useState(false),
    [discard, setDiscard] = useState(false);
  const { variant, qty, extras } = d;
  const variants = recipes.filter(
    (r) => r.active && (r.manual || withMarkup(base(r), settings.markup)) > 0,
  );
  const r = variants.find((r) => r.id === variant) || variants[0],
    choices = r ? toppings.filter((t) => effective(t, r.name) > 0) : [];
  const chosen = choices.filter((t) => extras.includes(t.id)),
    extra = sum(chosen.map((t) => effective(t, r.name)));
  const unit = r
    ? r.manual
      ? r.manual + withMarkup(extra, settings.markup)
      : withMarkup(base(r) + extra, settings.markup)
    : 0;
  const gross = sum(d.lines.map((l) => l.price * l.qty)),
    deposit = original ? paid(original) : toCents(d.advance);
  function patch(part: Partial<Draft>) {
    const next = { ...d, ...part };
    setD(next);
    drafts[key] = next;
    setDraftStatus("Borrador guardado");
    fail("");
  }
  function add() {
    if (!r || !Number.isSafeInteger(Number(qty)) || Number(qty) < 1) {
      fail("Escribe una cantidad entera mayor que cero.");
      return;
    }
    patch({
      qty: "1",
      extras: [],
      variant: r.id,
      lines: [
        ...d.lines,
        {
          name: r.name,
          flavor: r.flavor,
          qty: Number(qty),
          price: unit,
          cost: base(r) + extra,
          unit: r.unit,
          toppings: chosen.map((t) => t.name),
        },
      ],
    });
  }
  function validate(e: React.FormEvent) {
    e.preventDefault();
    if (!d.client.trim() || !d.date)
      return fail("Completa el cliente y la fecha programada.");
    if (!d.lines.length) return fail("Añade al menos una línea al pedido.");
    if (d.lines.some((l) => !Number.isSafeInteger(l.qty) || l.qty < 1))
      return fail("Revisa las cantidades del pedido.");
    if (deposit > gross)
      return fail("El total debe cubrir los abonos recibidos.");
    if (!original && deposit > 0 && !settings.methods.includes(d.method))
      return fail("Selecciona el método del anticipo.");
    setReview(true);
  }
  return (
    <>
      <button
        className="link back"
        onClick={() => go(original ? "ficha" : "pedidos", original?.id)}
      >
        <Icon name="back" size={15} />{" "}
        {original ? "Ficha del pedido" : "Pedidos"}
      </button>
      <Heading
        title={original ? "Editar " + idText(original.id) : "Nuevo pedido"}
        desc={
          original
            ? "Ajusta la entrega o las líneas y revisa los cambios."
            : "Elige los productos y revisa el saldo antes de confirmar."
        }
      />
      <form onSubmit={validate} className="work-grid">
        <div className="stack">
          <section className="card">
            <h2>Datos de entrega</h2>
            <div className="fields">
              <Field label="Nombre del cliente">
                <input
                  required
                  value={d.client}
                  onChange={(e) => patch({ client: e.target.value })}
                />
              </Field>
              <Field label="Fecha programada">
                <DateInput
                  required
                  value={d.date}
                  change={(date) => patch({ date })}
                />
              </Field>
              <Field label="Teléfono (opcional)">
                <input
                  type="tel"
                  value={d.phone}
                  onChange={(e) => patch({ phone: e.target.value })}
                />
              </Field>
              <Field label="Notas (opcional)">
                <input
                  value={d.notes}
                  onChange={(e) => patch({ notes: e.target.value })}
                />
              </Field>
            </div>
          </section>
          <section className="card">
            <h2>Agregar productos</h2>
            {variants.length ? (
              <>
                <div className="fields">
                  <VariantPicker
                    recipes={variants}
                    selected={r}
                    choose={(id) => patch({ variant: id, extras: [] })}
                  />
                  <Field label={"Cantidad (" + (r?.unit || "unidad") + ")"}>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={qty}
                      onChange={(e) => patch({ qty: e.target.value })}
                    />
                  </Field>
                </div>
                {r && (
                  <>
                    <fieldset>
                      <legend>Toppings opcionales</legend>
                      <div className="checks">
                        {choices.map((t) => (
                          <label key={t.id}>
                            <input
                              type="checkbox"
                              checked={extras.includes(t.id)}
                              onChange={(e) =>
                                patch({
                                  variant: r.id,
                                  extras: e.target.checked
                                    ? [...extras, t.id]
                                    : extras.filter((id) => id !== t.id),
                                })
                              }
                            />
                            {t.name}{" "}
                            <small>
                              +
                              {money(
                                withMarkup(
                                  effective(t, r.name),
                                  settings.markup,
                                ),
                              )}
                            </small>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div className="row">
                      <strong>
                        {money(unit)} / {r.unit}
                      </strong>
                      <Btn icon="plus" onClick={add}>
                        Agregar línea
                      </Btn>
                    </div>
                  </>
                )}
              </>
            ) : (
              <Empty title="Configura tu primera variante">
                <Btn onClick={() => go("receta")}>
                  Registrar primer producto
                </Btn>
              </Empty>
            )}
          </section>
          <section className="card">
            <h2>Líneas del pedido</h2>
            {d.lines.length ? (
              d.lines.map((l, i) => (
                <div className="cart-line" key={i}>
                  <div>
                    <b>
                      {l.name} · {l.flavor}
                    </b>
                    <small>
                      {l.toppings.join(", ") || "Sin topping"} ·{" "}
                      {money(l.price)} / {l.unit}
                    </small>
                  </div>
                  <input
                    aria-label={"Cantidad línea " + (i + 1)}
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={l.qty || ""}
                    onChange={(e) =>
                      patch({
                        lines: d.lines.map((v, j) =>
                          j === i ? { ...v, qty: Number(e.target.value) } : v,
                        ),
                      })
                    }
                  />
                  <strong>{money(l.qty * l.price)}</strong>
                  <Btn
                    icon="trash"
                    aria-label={"Quitar línea " + (i + 1)}
                    disabled={!!original && d.lines.length === 1}
                    onClick={() =>
                      patch({ lines: d.lines.filter((_, j) => j !== i) })
                    }
                  />
                </div>
              ))
            ) : (
              <Empty title="El pedido aún está vacío">
                Agrega un producto para ver su subtotal.
              </Empty>
            )}
          </section>
        </div>
        <aside className="card summary">
          <h2>Resumen del pedido</h2>
          <div className="draft-state" role="status">
            <Icon
              name={draftStatus === "Sin cambios" ? "edit" : "check"}
              size={16}
            />
            <div>
              <b>{draftStatus}</b>
              <small>Guardado simulado · solo en esta sesión</small>
            </div>
          </div>
          <div className="line-between">
            <span>Total</span>
            <strong>{money(gross)}</strong>
          </div>
          {original ? (
            <div className="line-between">
              <span>Ya abonado</span>
              {money(deposit)}
            </div>
          ) : (
            <>
              <Field label="Anticipo recibido (COP)">
                <DecimalInput
                  placeholder="0"
                  value={d.advance}
                  change={(advance) => patch({ advance })}
                />
              </Field>
              {deposit > 0 && (
                <Field label="Método de pago">
                  <select
                    required
                    value={d.method}
                    onChange={(e) => patch({ method: e.target.value })}
                  >
                    <option value="">Seleccionar</option>
                    {settings.methods.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </Field>
              )}
              {!settings.methods.length && (
                <Btn onClick={() => go("ajustes")}>Configurar métodos</Btn>
              )}
            </>
          )}
          <div className="balance">
            <span>Saldo por cobrar</span>
            <strong>{money(gross - deposit)}</strong>
          </div>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <Btn kind="primary" type="submit" icon="check">
            Revisar pedido
          </Btn>
          <Btn kind="danger" onClick={() => setDiscard(true)}>
            Descartar borrador
          </Btn>
        </aside>
      </form>
      {review && (
        <Modal
          title={
            original
              ? "Confirmar edición del pedido"
              : "Confirmar pedido de demostración"
          }
          close={() => setReview(false)}
        >
          <p>
            {d.client} · Entrega el {dayLabel(d.date)}.
          </p>
          {original && (
            <div className="line-between">
              <span>Total anterior</span>
              <b>{money(total(original))}</b>
            </div>
          )}
          {d.lines.map((l, i) => (
            <div className="line-between" key={i}>
              <span>
                {formatMoney.format(l.qty)} × {l.name} · {l.flavor}
              </span>
              <b>{money(l.price * l.qty)}</b>
            </div>
          ))}
          <div className="line-between">
            <span>Total del pedido</span>
            <b>{money(gross)}</b>
          </div>
          <div className="line-between">
            <span>{original ? "Abonos registrados" : "Anticipo"}</span>
            <b>{money(deposit)}</b>
          </div>
          <div className="line-between">
            <span>Saldo por cobrar</span>
            <b>{money(gross - deposit)}</b>
          </div>
          <Btn
            kind="primary"
            onClick={() => {
              delete drafts[key];
              save(d, original);
            }}
          >
            Confirmar en la demo
          </Btn>
        </Modal>
      )}
      {discard && (
        <Modal
          title="¿Descartar este borrador?"
          close={() => setDiscard(false)}
        >
          <p>Se perderán los cambios que hiciste en este formulario.</p>
          <div className="actions">
            <Btn onClick={() => setDiscard(false)}>Seguir editando</Btn>
            <Btn
              kind="destructive"
              onClick={() => {
                delete drafts[key];
                go(original ? "ficha" : "pedidos", original?.id);
              }}
            >
              Descartar
            </Btn>
          </div>
        </Modal>
      )}
    </>
  );
}
function Detail({
  o,
  go,
  change,
  methods,
}: {
  o: Order;
  go: Navigate;
  change: (o: Order) => void;
  methods: string[];
}) {
  const [action, set] = useState(""),
    [amount, setAmount] = useState(""),
    [method, setMethod] = useState(""),
    [status, setStatus] = useState<Status>(o.state),
    [ok, setOk] = useState(false),
    [error, fail] = useState("");
  function open(s: string) {
    set(s);
    setAmount("");
    setMethod("");
    setStatus(o.state);
    setOk(false);
    fail("");
  }
  function confirm(e: React.FormEvent) {
    e.preventDefault();
    const next = { ...o, moves: [...o.moves], history: [...o.history] };
    if (action === "Registrar abono") {
      const value = toCents(amount);
      if (!method || value <= 0 || value > balance(o))
        return fail(
          "Elige un método y un importe positivo que no supere el saldo.",
        );
      next.moves.push({ amount: value, method, date: TODAY });
    }
    if (action === "Cambiar estado") next.state = status;
    if (action === "Marcar como entregado") {
      next.state = "Entregado";
      next.delivered = TODAY;
    }
    if (action === "Cancelar pedido") {
      if (!ok) return;
      next.state = "Cancelado";
      next.moves.push(
        ...o.moves
          .filter((m) => m.amount > 0)
          .map((m) => ({ ...m, date: TODAY, amount: -m.amount })),
      );
    }
    next.history.push(
      action +
        (action === "Cambiar estado" ? " · " + status : "") +
        " · " +
        dayLabel(TODAY),
    );
    change(next);
    set("");
  }
  return (
    <>
      <button className="link back" onClick={() => go("pedidos")}>
        <Icon name="back" size={15} /> Pedidos
      </button>
      <Heading
        title={idText(o.id)}
        desc={o.client + " · Entrega programada el " + dayLabel(o.date)}
      >
        <Pill state={o.state} />
        <span className="tag">{paymentStatus(o)}</span>
      </Heading>
      <div className="work-grid">
        <div className="stack">
          <section className="card">
            <h2>Detalle del pedido</h2>
            {o.lines.map((l, i) => (
              <div className="line-between" key={i}>
                <div>
                  <b>
                    {l.name} · {l.flavor}
                  </b>
                  <small>
                    {formatMoney.format(l.qty)} × {money(l.price)} / {l.unit} ·{" "}
                    {l.toppings.join(", ") || "Sin topping"}
                  </small>
                </div>
                <strong>{money(l.price * l.qty)}</strong>
              </div>
            ))}
            {o.notes && <p>{o.notes}</p>}
            {o.phone && <p>Teléfono {o.phone}</p>}
            {o.delivered && <p>Entrega real · {dayLabel(o.delivered)}</p>}
          </section>
          <section className="card">
            <h2>Historial financiero</h2>
            {o.moves.length ? (
              o.moves.map((m, i) => (
                <div key={i} className="line-between">
                  <div>
                    <b>
                      {m.amount < 0 ? "Devolución" : "Abono"} · {m.method}
                    </b>
                    <small>{dayLabel(m.date)}</small>
                  </div>
                  <b className={m.amount < 0 ? "negative" : ""}>
                    {money(m.amount)}
                  </b>
                </div>
              ))
            ) : (
              <Empty title="Aún no hay abonos" />
            )}
          </section>
          <section className="card">
            <h2>Historial de cambios</h2>
            {o.history.map((h, i) => (
              <p key={i}>{h}</p>
            ))}
          </section>
        </div>
        <aside className="card summary">
          <h2>Gestión del pedido</h2>
          <div className="line-between">
            <span>Total</span>
            <b>{money(total(o))}</b>
          </div>
          <div className="line-between">
            <span>Abonado neto</span>
            <b>{money(paid(o))}</b>
          </div>
          <div className="balance">
            <span>Saldo</span>
            <strong>{money(balance(o))}</strong>
          </div>
          {balance(o) > 0 && (
            <Btn
              kind="primary"
              icon="wallet"
              onClick={() => open("Registrar abono")}
            >
              Registrar abono
            </Btn>
          )}
          {active(o) ? (
            <>
              <Btn icon="edit" onClick={() => go("editar", o.id)}>
                Editar pedido
              </Btn>
              {[
                "Cambiar estado",
                "Marcar como entregado",
                "Cancelar pedido",
              ].map((s) => (
                <Btn
                  key={s}
                  kind={s === "Cancelar pedido" ? "danger" : ""}
                  icon={
                    s === "Cancelar pedido"
                      ? "stop"
                      : s === "Marcar como entregado"
                        ? "check"
                        : "list"
                  }
                  onClick={() => open(s)}
                >
                  {s}
                </Btn>
              ))}
            </>
          ) : (
            <p>
              El pedido {o.state.toLowerCase()} conserva su historial.
              {balance(o) > 0 && " Puedes cobrar el saldo pendiente."}
            </p>
          )}
        </aside>
      </div>
      {action && (
        <Modal title={action} close={() => set("")}>
          <form className="stack" onSubmit={confirm}>
            {action === "Registrar abono" ? (
              <>
                <p>Saldo por cobrar {money(balance(o))}</p>
                <Field label="Valor del abono (COP)">
                  <DecimalInput
                    required
                    positive
                    value={amount}
                    change={setAmount}
                  />
                </Field>
                <Field label="Método">
                  <select
                    required
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                  >
                    <option value="">Seleccionar</option>
                    {methods.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </Field>
              </>
            ) : action === "Cambiar estado" ? (
              <Field label="Estado operativo">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Status)}
                >
                  {STATES.slice(0, 3).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            ) : action === "Cancelar pedido" ? (
              <>
                <div className="danger-note">
                  <b>La cancelación es definitiva en esta sesión.</b>
                  <p>
                    La devolución se hace por fuera de Milú Manager. Total por
                    devolver en la simulación: {money(paid(o))}.
                  </p>
                </div>
                {o.moves.map((m, i) => (
                  <div className="line-between" key={i}>
                    <span>{m.method}</span>
                    <b>{money(m.amount)}</b>
                  </div>
                ))}
                <label className="check">
                  <input
                    type="checkbox"
                    required
                    checked={ok}
                    onChange={(e) => setOk(e.target.checked)}
                  />
                  {paid(o)
                    ? "Simular que ya se devolvió todo por los métodos originales."
                    : "Confirmar la cancelación sin abonos."}
                </label>
              </>
            ) : (
              <p>
                Al confirmar, el pedido queda entregado el {dayLabel(TODAY)} y
                se cierra la edición. Saldo pendiente {money(balance(o))}.
              </p>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className="actions">
              <Btn onClick={() => set("")}>Volver a la ficha</Btn>
              <Btn
                type="submit"
                kind={action === "Cancelar pedido" ? "destructive" : "primary"}
                disabled={action === "Cancelar pedido" && !ok}
              >
                {action === "Cancelar pedido"
                  ? "Confirmar cancelación"
                  : action === "Marcar como entregado"
                    ? "Confirmar entrega"
                    : action === "Registrar abono"
                      ? "Confirmar abono"
                      : "Confirmar cambio"}
              </Btn>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
