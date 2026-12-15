// Staff roles and what each one may open. Pure code (client + server).

export const areas = ["overview", "quotations", "bookings", "dispatch", "invoices", "expenses", "reports", "customers", "pricing", "vehicles", "pages", "settings", "staff"] as const;
export type Area = (typeof areas)[number];

export const roles = ["owner", "manager", "sales", "accounts", "dispatcher"] as const;
export type Role = (typeof roles)[number];

export const roleLabel: Record<Role, string> = {
  owner: "Owner",
  manager: "Manager",
  sales: "Sales",
  accounts: "Accounts",
  dispatcher: "Dispatcher",
};

export const roleHelp: Record<Role, string> = {
  owner: "Everything. Owners are the emails in ADMIN_EMAILS on Vercel.",
  manager: "Everything, including adding staff.",
  sales: "Quotations, bookings, customers, pricing, vehicles.",
  accounts: "Invoices, receipts, expenses, reports, customers, bookings.",
  dispatcher: "Bookings, dispatch board, drivers, vehicles.",
};

const all = new Set<Area>(areas);
const access: Record<Role, Set<Area>> = {
  owner: all,
  manager: all,
  sales: new Set<Area>(["overview", "quotations", "bookings", "customers", "pricing", "vehicles"]),
  accounts: new Set<Area>(["overview", "invoices", "expenses", "reports", "customers", "bookings"]),
  dispatcher: new Set<Area>(["overview", "bookings", "dispatch", "vehicles"]),
};

export const can = (role: Role | null | undefined, area: Area) => !!role && (access[role]?.has(area) ?? false);

/** Which area an admin URL belongs to (for the menu). */
export function areaOf(href: string): Area {
  const seg = href.replace(/^\/admin\/?/, "").split("/")[0];
  const map: Record<string, Area> = {
    "": "overview",
    account: "overview",
    quotations: "quotations",
    bookings: "bookings",
    dispatch: "dispatch",
    drivers: "dispatch",
    invoices: "invoices",
    receipts: "invoices",
    expenses: "expenses",
    reports: "reports",
    customers: "customers",
    pricing: "pricing",
    vehicles: "vehicles",
    pages: "pages",
    settings: "settings",
    staff: "staff",
  };
  return map[seg] ?? "overview";
}
