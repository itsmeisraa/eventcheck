import type { ScanResult } from "../types/api";
import { api } from "./api";

export function validateScan(token: string, eventId?: number): Promise<ScanResult> {
  return api.validateScan(token, eventId);
}
