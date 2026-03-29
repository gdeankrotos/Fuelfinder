import type { FuelType } from "../types";

export const FUEL_TYPE_COLOURS: Record<FuelType, string> = {
  E10: "#3b82f6", // blue
  E5: "#8b5cf6", // purple
  B7: "#f59e0b", // amber
  SDV: "#ec4899", // pink
};

export const FUEL_TYPE_ORDER: FuelType[] = ["E10", "E5", "B7", "SDV"];

export function fuelTypeLabel(type: FuelType): string {
  const labels: Record<FuelType, string> = {
    E10: "Unleaded (E10)",
    E5: "Premium (E5)",
    B7: "Diesel (B7)",
    SDV: "Super Diesel",
  };
  return labels[type];
}

export function isValidFuelType(type: string): type is FuelType {
  return ["E10", "E5", "B7", "SDV"].includes(type);
}
