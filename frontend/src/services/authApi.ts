import type { TokenResponse, User } from "../types/api";
import { api } from "./api";

export function login(email: string, password: string): Promise<TokenResponse> {
  return api.authLogin(email, password);
}

export function register(
  full_name: string,
  email: string,
  password: string,
  options?: { is_estin?: boolean; institution?: string },
): Promise<TokenResponse> {
  return api.authRegister({
    full_name,
    email,
    password,
    is_estin: options?.is_estin ?? true,
    institution: options?.institution,
  });
}

export function fetchMe(): Promise<User> {
  return api.authMe();
}
