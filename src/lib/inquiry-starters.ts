/** Ready-written questions visitors can add to an inquiry message with one tap. */
export const QUESTION_STARTERS: { label: string; text: string }[] = [
  { label: "Prices & minimum order", text: "Could you send prices and your minimum order quantity?" },
  { label: "Lead time & shipping", text: "What is the lead time, and can you ship to my country? Please include shipping options." },
  { label: "Samples", text: "Is it possible to order a sample before a larger order?" },
  { label: "Custom size or finish", text: "Can this be made in a different size or finish? I will describe the changes below." },
  { label: "Private label", text: "Do you offer private label or custom branding and packaging?" },
];

/** Adds the question on its own line, or takes it out again if it is already in the message. */
export function toggleQuestion(message: string, question: string): string {
  if (message.includes(question)) {
    return message
      .replace(question, "")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/^\s*\n|\n\s*$/g, "")
      .trim();
  }
  const base = message.replace(/\s+$/, "");
  return base ? `${base}\n${question}` : question;
}
