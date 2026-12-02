// Datos de ensayo. El único reloj de estos ejemplos es el de la sesión ficticia.
const TODAY = "2026-11-26";
const STATES = [
  "Pendiente",
  "En preparación",
  "Listo para entregar",
  "Entregado",
  "Cancelado",
] as const;
type Status = (typeof STATES)[number];
type Measure = "g" | "kg" | "ml" | "L" | "und";
type Ingredient = {
  name: string;
  qty: string;
  unit: Measure;
  buy: Measure;
  price: number;
};
type Recipe = {
  id: number;
  name: string;
  flavor: string;
  unit: string;
  ingredients: Ingredient[];
  labor: number;
  other: number;
  manual: number;
  active: boolean;
  version: number;
};
type Topping = {
  id: number;
  name: string;
  cost: number;
  active: boolean;
  rules: Record<string, { available: boolean; cost: number | null }>;
};
type Line = {
  name: string;
  flavor: string;
  unit: string;
  qty: number;
  price: number;
  cost: number;
  toppings: string[];
};
type Movement = { date: string; amount: number; method: string };
type Order = {
  id: number;
  client: string;
  phone: string;
  date: string;
  delivered?: string;
  state: Status;
  notes: string;
  lines: Line[];
  moves: Movement[];
  history: string[];
};
type Settings = {
  name: string;
  contact: string;
  markup: string;
  methods: string[];
  backup: string;
};
const standard: Settings = {
  name: "La Magia de Milú",
  contact: "",
  markup: "35",
  methods: ["Efectivo", "Transferencia"],
  backup: "",
};
const formatMoney = new Intl.NumberFormat("es-CO", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const copFormat = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
  useGrouping: true,
});
const fractionalCop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: true,
});
const money = (cents: number) =>
  (cents % 100 ? fractionalCop : copFormat).format(cents / 100);
const idText = (id: number) => "PED-" + String(id).padStart(4, "0");
const dayLabel = (
  date: string,
  options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  },
) =>
  new Intl.DateTimeFormat("es-CO", { ...options, timeZone: "UTC" }).format(
    new Date(date + "T12:00:00Z"),
  );
const monthName = (month: string) =>
  dayLabel(month + "-01", { month: "long", year: "numeric" });
const total = (o: Order) => o.lines.reduce((s, l) => s + l.price * l.qty, 0);
const costOf = (o: Order) => o.lines.reduce((s, l) => s + l.cost * l.qty, 0);
const paid = (o: Order) => o.moves.reduce((s, m) => s + m.amount, 0);
const balance = (o: Order) =>
  o.state === "Cancelado" ? 0 : total(o) - paid(o);
const active = (o: Order) => STATES.slice(0, 3).includes(o.state);
const paymentStatus = (o: Order) =>
  o.state === "Cancelado"
    ? "No aplica"
    : balance(o) === 0
      ? "Pagado"
      : paid(o) > 0
        ? "Abonado"
        : "Sin pagar";
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
function decimalParts(input: string): [bigint, bigint] {
  const [a, b = ""] = input.replace(",", ".").split(".");
  return [/^\d+$/.test(a + b) ? BigInt(a + b) : 0n, 10n ** BigInt(b.length)];
}
function rounded(n: bigint, d: bigint) {
  return Number((n * 2n + d) / (2n * d));
}
function toCents(input: string) {
  const [n, d] = decimalParts(input);
  return rounded(n * 100n, d);
}
function withMarkup(cents: number, markup: string) {
  const [n, d] = decimalParts(markup);
  return rounded(BigInt(cents) * (100n * d + n), 100n * d);
}
const dimension = (u: Measure) =>
  u === "kg" || u === "g" ? "masa" : u === "und" ? "unidad" : "volumen";
const unitScale = (u: Measure) => (u === "kg" || u === "L" ? 1000n : 1n);
function ingredientCost(i: Ingredient) {
  const [q, d] = decimalParts(i.qty);
  return dimension(i.unit) !== dimension(i.buy)
    ? 0
    : rounded(BigInt(i.price) * q * unitScale(i.unit), d * unitScale(i.buy));
}
const base = (r: Recipe) =>
  sum(r.ingredients.map(ingredientCost)) + r.labor + r.other;
const demoRecipes: Recipe[] = [
  ["Torta artesanal", "Vainilla", 72000],
  ["Cupcakes", "Chocolate", 36000],
  ["Brownies", "Cacao", 42000],
  ["Ponqué", "Naranja", 54000],
].map(([name, flavor, price], i) => ({
  id: i + 1,
  name: String(name),
  flavor: String(flavor),
  unit: i === 1 || i === 2 ? "docena" : "unidad",
  active: true,
  version: 1,
  manual: Number(price) * 100,
  labor: 900000 + i * 50000,
  other: 300000,
  ingredients: [
    {
      name: "Harina de trigo",
      qty: "500",
      unit: "g",
      buy: "kg",
      price: 500000,
    },
    {
      name: "Mezcla de " + String(flavor).toLowerCase(),
      qty: "1",
      unit: "und",
      buy: "und",
      price: 830000 + i * 45000,
    },
    { name: "Mantequilla", qty: "200", unit: "g", buy: "kg", price: 1800000 },
    { name: "Azúcar", qty: "200", unit: "g", buy: "kg", price: 400000 },
    { name: "Huevos", qty: "3", unit: "und", buy: "und", price: 60000 },
  ],
}));
const demoToppings: Topping[] = [
  {
    id: 1,
    name: "Arequipe",
    cost: 200000,
    active: true,
    rules: {
      Ponqué: { available: true, cost: 350000 },
      Brownies: { available: false, cost: null },
    },
  },
  { id: 2, name: "Frutos rojos", cost: 450000, active: true, rules: {} },
  { id: 3, name: "Chocolate", cost: 300000, active: true, rules: {} },
];
const demoNames = [
  "Casa Magnolia",
  "Casa Avellana",
  "Mesa de Abril",
  "Jardín Lavanda",
  "Casa Violeta",
  "Casa Almendra",
  "Café Nube",
  "Casa Canela",
];
function demoLine(i: number, qty: number): Line {
  const r = demoRecipes[i];
  return {
    name: r.name,
    flavor: r.flavor,
    unit: r.unit,
    qty,
    price: r.manual,
    cost: base(r),
    toppings: [],
  };
}
function seedOrders(): Order[] {
  const orders: Order[] = [];
  function add(
    client: string,
    date: string,
    state: Status,
    lines: Line[],
    deposit: number,
    method: string,
  ) {
    const o: Order = {
      id: 101 + orders.length,
      client,
      date,
      state,
      phone: "",
      notes: "",
      lines,
      moves: [],
      history: ["Pedido de demostración creado."],
    };
    if (state === "Entregado") o.delivered = date;
    if (deposit) o.moves.push({ date, method, amount: deposit });
    if (state === "Cancelado" && deposit)
      o.moves.push({ date, method, amount: -deposit });
    orders.push(o);
    return o;
  }
  for (let m = 6; m <= 11; m++) {
    const count = [4, 6, 5, 7, 6, 8][m - 6];
    for (let j = 0; j < count; j++) {
      const line = demoLine((m + j) % 4, 1 + (j % 3));
      add(
        demoNames[(j + m) % 8],
        `2026-${String(m).padStart(2, "0")}-${String(j * 3 + 1).padStart(2, "0")}`,
        "Entregado",
        [line],
        line.price * line.qty - (j === 7 ? 2500000 : 0),
        j % 2 ? "Transferencia" : "Efectivo",
      );
    }
  }
  const upcoming = [
    add(
      "Casa Magnolia",
      TODAY,
      "Listo para entregar",
      [demoLine(0, 2), demoLine(1, 1)],
      5000000,
      "Transferencia",
    ),
    add(
      "Casa Avellana",
      TODAY,
      "En preparación",
      [demoLine(2, 2)],
      3000000,
      "Efectivo",
    ),
    add("Mesa de Abril", "2026-11-27", "Pendiente", [demoLine(1, 3)], 0, ""),
    add(
      "Jardín Lavanda",
      "2026-11-28",
      "En preparación",
      [demoLine(3, 2)],
      0,
      "",
    ),
    add(
      "Casa Violeta",
      "2026-11-30",
      "Pendiente",
      [demoLine(0, 1)],
      2000000,
      "Transferencia",
    ),
  ];
  upcoming.forEach((o) => o.moves.forEach((m) => (m.date = "2026-11-24")));
  add(
    "Café Nube",
    "2026-11-17",
    "Cancelado",
    [demoLine(1, 1)],
    1500000,
    "Efectivo",
  );
  return orders;
}
function readDemo<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("milu.visual.v1." + key) || "null") ??
      fallback
    );
  } catch {
    return fallback;
  }
}
function writeDemo(key: string, value: unknown) {
  try {
    localStorage.setItem("milu.visual.v1." + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
