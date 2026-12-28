import type { Round, Scorecard } from "./pushback";
import { sampleResult } from "./sample";

/** A written practice for the first question of the sample brief, for people who haven't signed in. */
export const pushbackExample: { question: string; answer: string; rounds: (Round & { claim: string })[]; card: Scorecard } = {
  question: sampleResult.dossier.questions[0],
  answer: "I'd disable the Refund button after the first tap, so the second tap does nothing. That makes it completely safe.",
  rounds: [
    {
      claim: "That makes it completely safe",
      followUp: "Completely safe? What if the page is slow, so they refresh it and tap again?",
      reply: "Then the button is back, so the server has to check too. I'd save each refund with its payment ID and refuse a second one.",
    },
    {
      claim: "refuse a second one",
      followUp: "Two requests arrive at the same moment, and neither sees a refund yet. Which one do you refuse?",
      reply: "I'd put a unique rule on the payment ID in the database, so the second one fails. I've only read about that, I haven't built it.",
    },
  ],
  card: {
    clarity: { score: 4, reason: "Every step is in plain words.", quote: "so the second tap does nothing" },
    structure: { score: 3, reason: "You began with the button, but the real protection is on the server.", quote: "I'd disable the Refund button after the first tap" },
    evidence: { score: 2, reason: "Nothing here is something you've built, though you were honest about it.", quote: "I've only read about that, I haven't built it" },
    defence: { score: 4, reason: "You saw the hole both times and closed it.", quote: "I'd put a unique rule on the payment ID in the database" },
    fix: "Start with the unique rule on the payment ID, and don't call the button completely safe.",
  },
};

/** One weak claim being challenged, for the landing page and for people who haven't made a brief yet. All made up. */
export const pushbackMoment = {
  question: "Tell me about a project you're proud of.",
  answer:
    "I built a mess menu app in React for my hostel. Before that, people had to open a PDF every time. It made the page fifty percent faster, and now most of the hostel checks it before dinner.",
  claim: "It made the page fifty percent faster",
  followUp: "Fifty percent faster than what? How did you measure it?",
};
