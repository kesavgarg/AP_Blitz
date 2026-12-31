import { MessagesArchived } from "@/components/workspace/messages-archived";

export const metadata = { title: "Messages archived" };

/** Messaging is switched off. Every conversation is still in the database. */
export default function MessagesPage() {
  return <MessagesArchived />;
}
