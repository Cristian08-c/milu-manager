const { useState, useEffect, useRef } = React;
type Child = React.ReactNode;
const paths: Record<string, string> = {
  home: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  bag: "M5 7h14l1 14H4L5 7z M9 8V6a3 3 0 016 0v2",
  cake: "M3 15h18v6H3z M5 15V9h14v6 M5 12q2 3 4 0 3 3 5 0 3 3 5 0 M12 9V6 M12 2q-3 3 0 4 3-1 0-4z",
  chart: "M4 3v17h17 M8 15v-3 M13 15V7 M18 15v-6",
  settings: "M4 6h9m4 0h3 M4 12h3m4 0h9 M4 18h9m4 0h3 M13 4v4 M8 10v4 M15 16v4",
  plus: "M12 5v14 M5 12h14",
  arrow: "M4 12h15m-5-5 5 5-5 5",
  back: "M20 12H5m5-5-5 5 5 5",
  down: "m6 9 6 6 6-6",
  right: "m9 6 6 6-6 6",
  sun: "M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2 M16 12a4 4 0 11-8 0 4 4 0 018 0z",
  moon: "M20 15A9 9 0 019 3a9 9 0 1011 12z",
  calendar: "M4 5h16v16H4z M8 3v4m8-4v4 M4 10h16",
  wallet: "M3 7h17v13H3z M4 7V5l13-3v5 M15 12h6v4h-6z",
  coins:
    "M3 7c0-4 13-4 13 0s-13 4-13 0 M3 7v6c0 4 13 4 13 0V7 M9 17c1 4 12 4 12 0v-6",
  trend: "m3 17 6-6 4 3 8-9m-6 0h6v6",
  receipt: "M5 3h14v18l-3-2-4 2-4-2-3 2z M8 8h8m-8 4h6",
  box: "m3 7 9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10",
  leaf: "M20 3Q7 2 5 10q-2 8 7 8 8-1 8-15z M3 21l12-12",
  search: "M16 10a6 6 0 11-12 0 6 6 0 0112 0z M15 15l6 6",
  clock: "M21 12a9 9 0 11-18 0 9 9 0 0118 0z M12 6v6l4 2",
  check: "m4 12 5 5L20 6",
  close: "M6 6l12 12 M18 6 6 18",
  panel: "M3 4h18v16H3z M9 4v16",
  spark: "m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z",
  flask: "M9 3h6m-5 0v7L4 20h16l-6-10V3 M7 15h10",
  print: "M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5",
  edit: "m4 16-1 5 5-1L20 8l-4-4z M14 6l4 4",
  trash: "M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15",
  list: "M8 6h13M8 12h13M8 18h13 M3 6h1m-1 6h1m-1 6h1",
  dot: "M12 9a3 3 0 100 6 3 3 0 000-6z",
  stop: "M12 3a9 9 0 100 18 9 9 0 000-18z M6 6l12 12",
  store: "M3 9l2-6h14l2 6q-2 4-5 0-2 4-4 0-3 4-5 0-2 4-4 0z M5 12v9h14v-9",
  layers: "m2 8 10-5 10 5-10 5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  shield: "m12 3 8 3v6q0 5-8 10-8-5-8-10V6z",
  menu: "M3 6h18M3 12h18M3 18h18",
  book: "M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1z M12 5v15",
};
function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Btn({
  children,
  icon,
  kind = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: string;
  kind?: string;
}) {
  return (
    <button type="button" className={"btn " + kind} {...props}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
function Pill({ state }: { state: string }) {
  const i = STATES.indexOf(state as Status);
  return (
    <span className={"pill s" + i}>
      <Icon
        name={["clock", "cake", "box", "check", "stop"][i] || "dot"}
        size={13}
      />
      {state}
    </span>
  );
}
function Field({ label, children }: { label: string; children: Child }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Empty({ title, children }: { title: string; children?: Child }) {
  return (
    <div className="empty">
      <Icon name="layers" size={26} />
      <strong>{title}</strong>
      {children}
    </div>
  );
}
function Heading({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: string;
  children?: Child;
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: Child;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const d = ref.current!;
    const previous = document.activeElement as HTMLElement;
    d.showModal();
    return () => {
      d.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="row">
        <h2 id="dialog-title">{title}</h2>
        <Btn aria-label="Cerrar diálogo" icon="close" onClick={close} />
      </div>
      {children}
    </dialog>
  );
}
function Period({ month, set }: { month: string; set: (s: string) => void }) {
  const [opened, open] = useState(false),
    [year, chooseYear] = useState(""),
    [number, chooseMonth] = useState("");
  const label = monthName(month).replace(/^./, (c) => c.toUpperCase());
  return (
    <>
      <Btn
        kind="period"
        aria-label={"Período del informe: " + label}
        icon="calendar"
        onClick={() => {
          chooseYear(month.slice(0, 4));
          chooseMonth(month.slice(5));
          open(true);
        }}
      >
        {label}
        <Icon name="down" size={14} />
      </Btn>
      {opened && (
        <Modal title="Período del informe" close={() => open(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              set(year + "-" + number);
              open(false);
            }}
          >
            <div className="fields">
              <Field label="Mes">
                <select
                  value={number}
                  onChange={(e) => chooseMonth(e.target.value)}
                >
                  {Array.from({ length: 12 }, (_, i) =>
                    String(i + 1).padStart(2, "0"),
                  ).map((m) => (
                    <option key={m} value={m}>
                      {dayLabel("2026-" + m + "-01", { month: "long" })}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Año">
                <input
                  required
                  type="number"
                  min="1000"
                  max="9999"
                  step="1"
                  value={year}
                  onChange={(e) => chooseYear(e.target.value)}
                />
              </Field>
            </div>
            <Btn kind="primary" type="submit">
              Aplicar período
            </Btn>
          </form>
        </Modal>
      )}
    </>
  );
}
function Tabs({
  names,
  current,
  set,
}: {
  names: string[];
  current: string;
  set: (s: string) => void;
}) {
  return (
    <div className="tabs" role="group" aria-label="Vistas">
      {names.map((n) => (
        <button key={n} aria-pressed={n === current} onClick={() => set(n)}>
          {n}
        </button>
      ))}
    </div>
  );
}
function Search({
  value,
  set,
  label,
}: {
  value: string;
  set: (s: string) => void;
  label: string;
}) {
  return (
    <label className="search">
      <Icon name="search" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function PageButtons({
  page,
  set,
  count,
  size = 8,
}: {
  page: number;
  set: (n: number) => void;
  count: number;
  size?: number;
}) {
  const pages = Math.max(1, Math.ceil(count / size));
  return (
    <div className="pages">
      <small>
        {count} registros · Página {page} de {pages}
      </small>
      <div className="actions">
        <Btn
          aria-label="Página anterior"
          icon="back"
          disabled={page <= 1}
          onClick={() => set(page - 1)}
        />
        <Btn
          aria-label="Página siguiente"
          icon="arrow"
          disabled={page >= pages}
          onClick={() => set(page + 1)}
        />
      </div>
    </div>
  );
}

// El texto durante la edición conserva el cursor. El valor para la vista previa es decimal canónico.
function DecimalInput({
  value,
  change,
  precision = 2,
  positive = false,
  ...attrs
}: {
  value: string;
  change: (value: string) => void;
  precision?: number;
  positive?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const [editing, edit] = useState<string | null>(null);
  const pattern =
    "(?:[0-9]+|[0-9]{1,3}(?:\\.[0-9]{3})+)(?:,[0-9]{1," + precision + "})?";
  const formatted =
    value &&
    new Intl.NumberFormat("es-CO", {
      maximumFractionDigits: precision,
      useGrouping: true,
    }).format(Number(value));
  return (
    <input
      {...attrs}
      type="text"
      inputMode="decimal"
      pattern={pattern}
      title="Usa coma para decimales y punto para miles."
      value={editing ?? formatted}
      onChange={(e) => {
        const raw = e.target.value;
        edit(raw);
        const valid = new RegExp("^" + pattern + "$").test(raw);
        const canonical = valid
          ? raw.replaceAll(".", "").replace(",", ".")
          : "";
        e.target.setCustomValidity(
          raw && (!valid || (positive && Number(canonical) <= 0))
            ? "Escribe un valor válido en formato colombiano."
            : "",
        );
        change(canonical);
      }}
      onBlur={(e) => {
        if (e.target.validity.valid) edit(null);
      }}
    />
  );
}

function DateInput({
  value,
  change,
  ...attrs
}: {
  value: string;
  change: (iso: string) => void;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const [raw, edit] = useState(() => value.split("-").reverse().join("/"));
  return (
    <input
      {...attrs}
      type="text"
      placeholder="dd/mm/aaaa"
      maxLength={10}
      value={raw}
      onChange={(e) => {
        const text = e.target.value;
        const iso = text.split("/").reverse().join("-");
        const date = new Date(iso + "T12:00:00Z");
        const valid =
          /^\d{2}\/\d{2}\/\d{4}$/.test(text) &&
          Number.isFinite(date.getTime()) &&
          date.toISOString().slice(0, 10) === iso;
        e.target.setCustomValidity(
          text && !valid ? "Escribe una fecha válida (dd/mm/aaaa)." : "",
        );
        edit(text);
        change(valid ? iso : "");
      }}
    />
  );
}

type VariantChoice = Pick<Recipe, "id" | "name" | "flavor" | "unit">;
function VariantPicker({
  recipes,
  selected,
  choose,
}: {
  recipes: VariantChoice[];
  selected?: VariantChoice;
  choose: (id: number) => void;
}) {
  const [query, search] = useState(""),
    [open, show] = useState(false),
    [index, highlight] = useState(0);
  const label = (r: VariantChoice) => r.name + " · " + r.flavor;
  const fold = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const options = recipes.filter((r) =>
    fold(r.name + " " + r.flavor).includes(fold(query)),
  );
  function pick(r: VariantChoice) {
    choose(r.id);
    show(false);
  }
  function start() {
    search("");
    highlight(0);
    show(true);
  }
  const activeId =
    open && options[index] ? "variante-" + options[index].id : undefined;
  React.useLayoutEffect(() => {
    if (activeId)
      document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);
  return (
    <div className="picker">
      <label className="field">
        <span>Producto y sabor</span>
        <span className="picker-input">
          <Icon name="search" />
          <input
            role="combobox"
            aria-label="Producto y sabor"
            aria-expanded={open}
            aria-controls="variantes"
            aria-autocomplete="list"
            aria-activedescendant={activeId}
            autoComplete="off"
            placeholder="Buscar producto o sabor"
            value={open ? query : selected ? label(selected) : ""}
            onFocus={start}
            onClick={() => {
              if (!open) start();
            }}
            onBlur={() => show(false)}
            onChange={(e) => {
              search(e.target.value);
              highlight(0);
              show(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && open) {
                e.preventDefault();
                show(false);
              }
              if (["ArrowDown", "ArrowUp"].includes(e.key)) {
                e.preventDefault();
                if (!open) start();
                else
                  highlight(
                    Math.max(
                      0,
                      Math.min(
                        options.length - 1,
                        index + (e.key === "ArrowDown" ? 1 : -1),
                      ),
                    ),
                  );
              }
              if (e.key === "Enter" && open) {
                e.preventDefault();
                if (options[index]) pick(options[index]);
              }
            }}
          />
          <Icon name="down" size={14} />
        </span>
      </label>
      <div
        id="variantes"
        role="listbox"
        aria-label="Variantes disponibles"
        className="picker-options"
        hidden={!open}
      >
        {options.map((r, i) => (
          <div
            key={r.id}
            id={"variante-" + r.id}
            role="option"
            aria-selected={i === index}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(r)}
          >
            <b>{r.name}</b>
            <span>
              {r.flavor} · {r.unit}
            </span>
          </div>
        ))}
        {!options.length && <p role="status">Sin coincidencias</p>}
      </div>
    </div>
  );
}

const backupFolders = ["D:\\Copias Milú", "E:\\Respaldos de repostería"];
const exportFolders = ["Documentos\\Exportaciones Milú", "E:\\Informes Milú"];
function FolderChoice({
  value,
  change,
  backup = false,
}: {
  value: string;
  change: (s: string) => void;
  backup?: boolean;
}) {
  const folders = backup ? backupFolders : exportFolders;
  return (
    <Field
      label={
        backup
          ? "Carpeta externa de ejemplo (opcional)"
          : "Carpeta de destino simulada"
      }
    >
      <select value={value} onChange={(e) => change(e.target.value)}>
        {backup && <option value="">Solo copia local</option>}
        {value && !folders.includes(value) && <option>{value}</option>}
        {folders.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>
    </Field>
  );
}
