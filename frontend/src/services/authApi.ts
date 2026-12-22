import type { TokenResponse, User } from "../types/api";
import { apiRequest } from "./apiClient";

export function login(email: string, password: string): Promise<TokenResponse> {
  return apiRequest<TokenResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
}

export function register(
  full_name: string,
  email: string,
  password: string,
): Promise<TokenResponse> {
  return apiRequest<TokenResponse>("/auth/register", {
    method: "POST",
    body: { full_name, email, password },
    auth: false,
  });
}

export function fetchMe(): Promise<User> {
  return apiRequest<User>("/auth/me");
}
