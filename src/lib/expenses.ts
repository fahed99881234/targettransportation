// Expense categories. Pure code (client + server).

export const expenseCategories: Record<string, string> = {
  fuel: "Fuel",
  tolls: "Tolls & parking",
  border: "Border fees & insurance",
  visa: "Visas & permits",
  maintenance: "Maintenance & repairs",
  vehicle_rent: "Vehicle rent / lease",
  driver_salary: "Driver salaries & commissions",
  staff_salary: "Office salaries",
  rent: "Office rent & utilities",
  marketing: "Marketing & ads",
  government: "Government fees",
  other: "Other",
};

export type ExpenseRow = {
  id: string;
  created_at: string;
  created_by: string | null;
  spent_on: string;
  category: string;
  amount_minor: number;
  currency: string;
  vehicle_id: string | null;
  driver_id: string | null;
  booking_id: string | null;
  paid_to: string | null;
  method: string;
  reference: string | null;
  notes: string | null;
};
