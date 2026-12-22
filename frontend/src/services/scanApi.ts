import type { ScanResult } from "../types/api";
import { apiRequest } from "./apiClient";

export function validateScan(token: string, eventId?: number): Promise<ScanResult> {
  return apiRequest<ScanResult>("/scan/validate", {
    method: "POST",
    body: eventId ? { token, event_id: eventId } : { token },
  });
}
