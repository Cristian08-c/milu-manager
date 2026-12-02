function Finance({
  orders,
  month,
  setMonth,
  go,
}: {
  orders: Order[];
  month: string;
  setMonth: (s: string) => void;
  go: Navigate;
}) {
  const names = [
    "Ventas y utilidad",
    "Caja",
    "Cuentas por cobrar",
    "Informes y exportaciones",
  ];
  const [tab, setTab] = useState(names[0]),
    [page, setPage] = useState(1),
    [modal, show] = useState(false),
    [report, pick] = useState("Ventas y utilidad"),
    [scope, scopeSet] = useState("Individual"),
    [q, search] = useState("");
  const simulatedFiles = useRef(new Set<string>());
  const [result, setResult] = useState("");
  const m = metrics(orders, month),
    debt = tab === names[2],
    cash = tab === names[1],
    exports = tab === names[3];
  const rows = cash
    ? m.moves.map((v) => ({
        id: v.id,
        cols: [
          dayLabel(v.date),
          v.method,
          v.amount < 0 ? "Devolución" : "Abono",
          money(v.amount),
        ],
        negative: v.amount < 0,
      }))
    : (debt ? orders.filter((o) => balance(o) > 0) : m.sales).map((o) => ({
        id: o.id,
        cols: debt
          ? [o.client, dayLabel(o.date), o.state, money(balance(o))]
          : [
              dayLabel(o.delivered!),
              o.client,
              money(total(o)),
              money(costOf(o)),
              money(total(o) - costOf(o)),
            ],
        negative: false,
      }));
  const filtered = rows.filter((r) =>
    (idText(r.id) + " " + r.cols.join(" "))
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <>
      <Heading
        title="Finanzas"
        desc="Ventas, movimientos de caja y cartera del negocio."
      >
        <Btn
          icon="print"
          onClick={() => {
            setResult("");
            show(true);
          }}
        >
          Exportar Excel
        </Btn>
      </Heading>
      <Tabs
        current={tab}
        names={names}
        set={(s) => {
          setTab(s);
          setPage(1);
          search("");
        }}
      />
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{tab}</h2>
            <p>
              {debt
                ? "Cartera global · incluye entregados con saldo"
                : cash
                  ? "Por fecha del movimiento"
                  : exports
                    ? "Selecciona el contenido del libro de Excel."
                    : "Por fecha real de entrega"}
            </p>
          </div>
          {!debt && (
            <Period
              month={month}
              set={(s) => {
                setMonth(s);
                setPage(1);
              }}
            />
          )}
        </div>
        {exports ? (
          <div className="report-grid">
            {[
              "Pedidos y detalle",
              "Ventas y utilidad",
              "Pagos y devoluciones",
              "Productos, costos y toppings",
              "Libro consolidado",
            ].map((n, i) => (
              <button
                className="choice"
                key={n}
                onClick={() => {
                  setResult("");
                  pick(i === 4 ? "Pedidos y detalle" : n);
                  scopeSet(i === 4 ? "Consolidada" : "Individual");
                  show(true);
                }}
              >
                <span>
                  <Icon name={i === 4 ? "layers" : "book"} />
                  <b>{n}</b>
                  <small>
                    {
                      [
                        "Entrega programada",
                        "Entrega real",
                        "Fecha del movimiento",
                        "Catálogo vigente",
                        "Todas las hojas",
                      ][i]
                    }
                  </small>
                </span>
                <Icon name="right" />
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="stats inline-stats">
              {debt ? (
                <Stat
                  name="Saldo por cobrar"
                  value={money(m.debt)}
                  icon="coins"
                  note="Todos los períodos"
                  tone="rose"
                />
              ) : cash ? (
                <>
                  <Stat
                    name="Entradas"
                    value={money(
                      sum(
                        m.moves
                          .filter((m) => m.amount > 0)
                          .map((m) => m.amount),
                      ),
                    )}
                    icon="wallet"
                    note="Abonos y anticipos"
                    tone="green"
                  />
                  <Stat
                    name="Salidas"
                    value={money(
                      sum(
                        m.moves
                          .filter((m) => m.amount < 0)
                          .map((m) => m.amount),
                      ),
                    )}
                    icon="wallet"
                    note="Devoluciones"
                    tone="rose"
                  />
                  <Stat
                    name="Caja neta"
                    value={money(m.cash)}
                    icon="coins"
                    note="Movimientos del período"
                    tone="ochre"
                  />
                </>
              ) : (
                <>
                  <Stat
                    name="Ventas realizadas"
                    value={money(m.revenue)}
                    icon="trend"
                    note="Pedidos entregados"
                    tone="purple"
                  />
                  <Stat
                    name="Costo reconocido"
                    value={money(m.cost)}
                    icon="box"
                    note="Al entregar"
                    tone="ochre"
                  />
                  <Stat
                    name="Utilidad realizada"
                    value={money(m.profit)}
                    icon="leaf"
                    note="Ventas menos costos"
                    tone="green"
                  />
                </>
              )}
            </div>
            <Search
              value={q}
              set={(v) => {
                search(v);
                setPage(1);
              }}
              label="Buscar en el informe"
            />
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {(debt
                      ? ["Pedido", "Cliente", "Programada", "Estado", "Saldo"]
                      : cash
                        ? ["Pedido", "Movimiento", "Método", "Tipo", "Importe"]
                        : [
                            "Pedido",
                            "Entrega real",
                            "Cliente",
                            "Venta",
                            "Costo",
                            "Utilidad",
                          ]
                    ).map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice((page - 1) * 8, page * 8).map((r, i) => (
                    <tr key={i}>
                      <td>
                        <button
                          className="link"
                          onClick={() => go("ficha", r.id)}
                        >
                          {idText(r.id)}
                        </button>
                      </td>
                      {r.cols.map((c, i) => (
                        <td
                          key={i}
                          className={
                            r.negative && i === r.cols.length - 1
                              ? "negative"
                              : ""
                          }
                        >
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!filtered.length && (
              <Empty title="Sin registros en este informe" />
            )}
            <PageButtons page={page} set={setPage} count={filtered.length} />
          </>
        )}
      </section>
      {result && (
        <p className="export-result" role="status">
          {result}
        </p>
      )}
      {modal && (
        <ExportPreview
          initialMonth={month}
          report={report}
          pick={pick}
          scope={scope}
          scopeSet={scopeSet}
          files={simulatedFiles.current}
          close={() => show(false)}
          finish={(path) => {
            simulatedFiles.current.add(path);
            setResult(
              "Exportación simulada a " + path + ". No se creó ningún archivo.",
            );
            show(false);
          }}
        />
      )}
    </>
  );
}

function ExportPreview({
  initialMonth,
  report,
  pick,
  scope,
  scopeSet,
  files,
  close,
  finish,
}: {
  initialMonth: string;
  report: string;
  pick: (s: string) => void;
  scope: string;
  scopeSet: (s: string) => void;
  files: Set<string>;
  close: () => void;
  finish: (path: string) => void;
}) {
  const [month, setMonth] = useState(initialMonth.slice(5)),
    [year, setYear] = useState(initialMonth.slice(0, 4));
  const [folder, setFolder] = useState(exportFolders[0]),
    [overwrite, confirmOverwrite] = useState(false);
  const reports = [
    "Pedidos y detalle",
    "Ventas y utilidad",
    "Pagos y devoluciones",
    "Productos, costos y toppings",
  ];
  const consolidated = scope === "Consolidada",
    catalog = report === reports[3];
  const dated = !consolidated && !catalog;
  const filename =
    "Milú - " +
    (consolidated ? "Consolidado" : report) +
    (dated ? " - " + year + "-" + month : "") +
    ".xlsx";
  const path = folder + "\\" + filename;
  return (
    <Modal
      title={
        overwrite ? "¿Reemplazar el archivo de ejemplo?" : "Exportar a Excel"
      }
      close={close}
    >
      {overwrite ? (
        <>
          <p>Ya simulaste una exportación a esta ubicación.</p>
          <div className="balance">
            <b>{path}</b>
          </div>
          <div className="actions">
            <Btn onClick={() => confirmOverwrite(false)}>Volver</Btn>
            <Btn kind="destructive" onClick={() => finish(path)}>
              Simular reemplazo
            </Btn>
          </div>
        </>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (files.has(path)) confirmOverwrite(true);
            else finish(path);
          }}
        >
          <p>
            Configura el libro de muestra. Esta simulación no escribe archivos.
          </p>
          <Field label="Modalidad">
            <select value={scope} onChange={(e) => scopeSet(e.target.value)}>
              <option>Individual</option>
              <option>Consolidada</option>
            </select>
          </Field>
          {!consolidated && (
            <Field label="Informe">
              <select value={report} onChange={(e) => pick(e.target.value)}>
                {reports.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
          )}
          {dated && (
            <div className="fields">
              <Field label="Mes">
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                >
                  {Array.from({ length: 12 }, (_, i) =>
                    String(i + 1).padStart(2, "0"),
                  ).map((n) => (
                    <option key={n} value={n}>
                      {dayLabel("2026-" + n + "-01", { month: "long" })}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Año">
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="[1-9][0-9]{3}"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </Field>
            </div>
          )}
          <FolderChoice value={folder} change={setFolder} />
          <div className="balance">
            <span>
              {consolidated
                ? "Todas las hojas · todos los períodos"
                : catalog
                  ? "Catálogo vigente"
                  : [
                      "Por entrega programada",
                      "Por entrega real",
                      "Por fecha de movimiento",
                    ][reports.indexOf(report)]}
            </span>
            <b>{filename}</b>
          </div>
          <div className="actions">
            <Btn onClick={close}>Cerrar vista previa</Btn>
            <Btn type="submit" kind="primary" icon="print">
              Simular exportación
            </Btn>
          </div>
        </form>
      )}
    </Modal>
  );
}
