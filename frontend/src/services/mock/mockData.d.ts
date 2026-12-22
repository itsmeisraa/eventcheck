export const DEMO_PASSWORD: string;

export interface DemoAccount {
  label: string;
  email: string;
  role: "PARTICIPANT" | "ORGANIZER" | "ADMIN";
  club: string | null;
}

export const DEMO_ACCOUNTS: DemoAccount[];
