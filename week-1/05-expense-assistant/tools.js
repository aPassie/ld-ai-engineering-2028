import { tool } from "langchain";
import * as z from "zod";

export const expenses = [
  { id: 1, category: "food", amount: 450 },
  { id: 2, category: "travel", amount: 1200 },
  { id: 3, category: "shopping", amount: 2500 },
  { id: 4, category: "food", amount: 800 },
  { id: 5, category: "entertainment", amount: 1500 },
  { id: 6, category: "travel", amount: 600 },
  { id: 7, category: "food", amount: 950 },
  { id: 8, category: "shopping", amount: 3000 },
  { id: 9, category: "utilities", amount: 1800 },
  { id: 10, category: "entertainment", amount: 700 },
];

export const monthlyBudget = 20000;

export function getTotalExpenses(list = expenses) {
  const totalSpent = list.reduce((sum, item) => sum + item.amount, 0);
  return {
    currency: "INR",
    totalSpent,
    transactionCount: list.length,
  };
}

export function getCategoryExpenses(category, list = expenses) {
  const normalized = typeof category === "string" ? category.trim().toLowerCase() : "";
  if (!normalized) {
    return {
      found: false,
      category: "",
      currency: "INR",
      message: "No expenses recorded for this category.",
    };
  }

  const matches = list.filter((item) => item.category.toLowerCase() === normalized);
  if (matches.length === 0) {
    return {
      found: false,
      category: normalized,
      currency: "INR",
      message: "No expenses recorded for this category.",
    };
  }

  const total = matches.reduce((sum, item) => sum + item.amount, 0);
  return {
    found: true,
    category: normalized,
    currency: "INR",
    total,
    transactionCount: matches.length,
  };
}

export function getExpenseBreakdown(list = expenses) {
  const grouped = list.reduce((acc, item) => {
    const key = item.category.toLowerCase();
    if (!acc[key]) {
      acc[key] = { category: key, total: 0, transactionCount: 0 };
    }
    acc[key].total += item.amount;
    acc[key].transactionCount += 1;
    return acc;
  }, {});

  const breakdown = Object.values(grouped).sort((a, b) => b.total - a.total);
  const totalSpent = breakdown.reduce((sum, item) => sum + item.total, 0);

  return {
    currency: "INR",
    totalSpent,
    breakdown,
    highestCategory: breakdown[0] ?? null,
  };
}

export function getBudgetStatus(proposedAmount, list = expenses, budget = monthlyBudget) {
  const totalSpent = list.reduce((sum, item) => sum + item.amount, 0);
  const remainingBudget = budget - totalSpent;
  const isOverBudget = remainingBudget < 0;

  const status = {
    currency: "INR",
    monthlyBudget: budget,
    totalSpent,
    remainingBudget,
    isOverBudget,
    overBudgetBy: isOverBudget ? Math.abs(remainingBudget) : 0,
  };

  if (proposedAmount !== undefined) {
    if (typeof proposedAmount !== "number" || !Number.isFinite(proposedAmount) || proposedAmount <= 0) {
      return { error: "proposedAmount must be a positive finite number." };
    }
    const remainingAfterProposed = remainingBudget - proposedAmount;
    status.proposedAmount = proposedAmount;
    status.canAfford = remainingAfterProposed >= 0;
    status.remainingAfterProposed = remainingAfterProposed;
    status.exceedsBudgetBy = remainingAfterProposed < 0 ? Math.abs(remainingAfterProposed) : 0;
  }

  return status;
}

export const totalExpensesTool = tool(
  async () => {
    console.log("[Tool] get_total_expenses called:", "{}");
    return JSON.stringify(getTotalExpenses());
  },
  {
    name: "get_total_expenses",
    description: "Calculate the total amount spent across all recorded expenses in INR.",
    schema: z.object({}),
  }
);

export const categoryExpensesTool = tool(
  async ({ category }) => {
    console.log("[Tool] get_category_expenses called:", JSON.stringify({ category }));
    return JSON.stringify(getCategoryExpenses(category));
  },
  {
    name: "get_category_expenses",
    description:
      "Calculate total spending for a specific expense category (such as food, travel, shopping, entertainment, utilities) or report if no records exist.",
    schema: z.object({
      category: z.string().min(1).describe("Expense category name to check"),
    }),
  }
);

export const expenseBreakdownTool = tool(
  async () => {
    console.log("[Tool] get_expense_breakdown called:", "{}");
    return JSON.stringify(getExpenseBreakdown());
  },
  {
    name: "get_expense_breakdown",
    description:
      "Get spending grouped by category sorted from highest to lowest, including the highest spending category.",
    schema: z.object({}),
  }
);

export const budgetStatusTool = tool(
  async ({ proposedAmount }) => {
    console.log("[Tool] get_budget_status called:", JSON.stringify({ proposedAmount }));
    return JSON.stringify(getBudgetStatus(proposedAmount));
  },
  {
    name: "get_budget_status",
    description:
      "Get the monthly budget, total spent, and remaining balance in INR. Optionally pass proposedAmount to check whether an extra purchase fits within the remaining budget.",
    schema: z.object({
      proposedAmount: z
        .number()
        .positive()
        .optional()
        .describe("Optional additional amount in INR the user is considering spending"),
    }),
  }
);
