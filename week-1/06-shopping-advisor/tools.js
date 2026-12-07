import { tool } from "langchain";
import * as z from "zod";

export const products = [
  { id: 1, name: "Lenovo IdeaPad", category: "laptop", price: 45000, stock: 8, ram: "8GB" },
  { id: 2, name: "ASUS Vivobook", category: "laptop", price: 55000, stock: 5, ram: "16GB" },
  { id: 3, name: "MacBook Air", category: "laptop", price: 90000, stock: 3, ram: "16GB" },
  { id: 4, name: "Dell Inspiron", category: "laptop", price: 60000, stock: 0, ram: "16GB" },
  { id: 5, name: "Logitech Mouse", category: "accessories", price: 1500, stock: 20 },
  { id: 6, name: "Mechanical Keyboard", category: "accessories", price: 3500, stock: 12 },
];

const CATEGORY_ALIASES = {
  laptop: "laptop",
  laptops: "laptop",
  accessory: "accessories",
  accessories: "accessories",
};

export function parseRamGB(ram) {
  if (typeof ram !== "string") return null;
  const match = ram.trim().match(/^(\d+(?:\.\d+)?)\s*gb$/i);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

function findProductByName(productName, catalog = products) {
  if (typeof productName !== "string" || !productName.trim()) return null;
  const term = productName.trim().toLowerCase();

  const exact = catalog.find((p) => p.name.toLowerCase() === term);
  if (exact) return exact;

  return (
    catalog.find(
      (p) => p.name.toLowerCase().includes(term) || term.includes(p.name.toLowerCase())
    ) ?? null
  );
}

export function searchProduct(productName, catalog = products) {
  const match = findProductByName(productName, catalog);
  if (!match) {
    return {
      found: false,
      productName: typeof productName === "string" ? productName.trim() : "",
      message: "Product not found in store catalog.",
    };
  }

  return {
    found: true,
    currency: "INR",
    product: {
      ...match,
      inStock: match.stock > 0,
    },
  };
}

export function filterProducts({ category, maxPrice, minRamGB }, catalog = products) {
  if (typeof category !== "string" || !category.trim()) {
    return { error: "category must be a non-empty string." };
  }
  if (maxPrice !== undefined && (typeof maxPrice !== "number" || !Number.isFinite(maxPrice) || maxPrice < 0)) {
    return { error: "maxPrice must be a non-negative finite number." };
  }
  if (minRamGB !== undefined && (typeof minRamGB !== "number" || !Number.isFinite(minRamGB) || minRamGB <= 0)) {
    return { error: "minRamGB must be a positive finite number." };
  }

  const rawCategory = category.trim().toLowerCase();
  const normalizedCategory = CATEGORY_ALIASES[rawCategory] || rawCategory;

  const matches = catalog.filter((p) => {
    if (p.category.toLowerCase() !== normalizedCategory) return false;
    if (maxPrice !== undefined && p.price > maxPrice) return false;
    if (minRamGB !== undefined) {
      const ramValue = parseRamGB(p.ram);
      if (ramValue === null || ramValue < minRamGB) return false;
    }
    return true;
  });

  return {
    currency: "INR",
    filters: {
      category: normalizedCategory,
      maxPrice,
      minRamGB,
    },
    count: matches.length,
    products: matches.map((p) => ({
      ...p,
      inStock: p.stock > 0,
    })),
  };
}

export function checkStock(productName, catalog = products) {
  const match = findProductByName(productName, catalog);
  if (!match) {
    return {
      found: false,
      productName: typeof productName === "string" ? productName.trim() : "",
      message: "Product not found in store catalog.",
    };
  }

  return {
    found: true,
    name: match.name,
    stock: match.stock,
    inStock: match.stock > 0,
    status: match.stock > 0 ? "In stock" : "Out of stock",
  };
}

export const searchProductTool = tool(
  async ({ productName }) => {
    console.log("[Tool] search_product called:", JSON.stringify({ productName }));
    return JSON.stringify(searchProduct(productName));
  },
  {
    name: "search_product",
    description:
      "Look up a specific product by name in the store catalog to check its price (INR), category, RAM, and stock.",
    schema: z.object({
      productName: z.string().min(1).describe("Product name to search for in the store"),
    }),
  }
);

export const filterProductsTool = tool(
  async ({ category, maxPrice, minRamGB }) => {
    console.log(
      "[Tool] filter_products called:",
      JSON.stringify({ category, maxPrice, minRamGB })
    );
    return JSON.stringify(filterProducts({ category, maxPrice, minRamGB }));
  },
  {
    name: "filter_products",
    description:
      "Filter store products by category (laptop or accessories), optional inclusive maxPrice in INR, and optional minRamGB. Returns matching products with stock counts.",
    schema: z.object({
      category: z.string().min(1).describe("Product category such as 'laptop' or 'accessories'"),
      maxPrice: z
        .number()
        .nonnegative()
        .optional()
        .describe("Optional inclusive maximum budget in INR"),
      minRamGB: z
        .number()
        .positive()
        .optional()
        .describe("Optional minimum RAM in GB (for example 16)"),
    }),
  }
);

export const checkStockTool = tool(
  async ({ productName }) => {
    console.log("[Tool] check_stock called:", JSON.stringify({ productName }));
    return JSON.stringify(checkStock(productName));
  },
  {
    name: "check_stock",
    description: "Check whether a specific product is currently in stock and how many units remain.",
    schema: z.object({
      productName: z.string().min(1).describe("Name of the product to check availability for"),
    }),
  }
);
