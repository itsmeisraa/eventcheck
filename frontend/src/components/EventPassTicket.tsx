import type { Ticket as TicketModel } from "../types/api";
import { Ticket as TicketPass } from "./Ticket";

export function EventPassTicket(props: {
  ticket: TicketModel;
  holderName: string;
  printing?: boolean;
}) {
  return <TicketPass {...props} />;
}
