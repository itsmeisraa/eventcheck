import type { Ticket as TicketModel } from "../types/api";

export function Ticket(props: {
  ticket: TicketModel;
  holderName: string;
  printing?: boolean;
}): JSX.Element;
