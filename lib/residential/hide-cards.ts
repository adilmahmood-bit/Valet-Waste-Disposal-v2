// Takes payment card numbers out of text before it leaves our server (the website chat).
// A number counts as a card when it has a card company's prefix and length and passes the card
// check digit, wherever it sits in a longer run of digits ("4242 4242 4242 4242 12/27 123").
const LABEL = "[card number removed]";

const PATTERNS: [RegExp, number[]][] = [
  [/^4/, [19, 16, 13]], // Visa
  [/^(5[1-5]|2(22[1-9]|2[3-9]|[3-6]|7[01]|720))/, [16]], // Mastercard
  [/^3[47]/, [15]], // American Express
  [/^(6011|65|64[4-9])/, [19, 16]], // Discover
  [/^3(0[0-5]|[689])/, [14]], // Diners Club
  [/^35/, [16]], // JCB
  [/^62/, [19, 18, 17, 16]], // UnionPay
];

const luhn = (d: string) =>
  [...d].reverse().reduce((s, c, i) => {
    const n = Number(c) * (i % 2 ? 2 : 1);
    return s + (n > 9 ? n - 9 : n);
  }, 0) % 10 === 0;

// How many digits at the start of `d` are a card number (0 = none).
function cardLength(d: string) {
  for (const [prefix, lengths] of PATTERNS) {
    if (!prefix.test(d)) continue;
    for (const n of lengths) if (d.length >= n && luhn(d.slice(0, n))) return n;
  }
  return 0;
}

// The expiry date and security code people type right after the number.
const AFTER = /^(?:[\s,;:.-]*(?:exp(?:iry|ires|iration)?(?: date)?|cvv2?|cvc|(?:security )?code|and)?[\s,;:.-]*(?:\d{1,2}\s?[/-]\s?\d{2,4}(?!\d)|\d{3,4}(?!\d|[ .-]\d{3})))+/i;

// Whole groups of digits first, so a ZIP typed in front of a card isn't taken for part of it. Then
// anywhere, for a card typed right up against other digits.
export const hideCards = (text: string) => hide(hide(text, true), false);

function hide(text: string, wholeGroups: boolean) {
  // Digits with only spaces or punctuation between them.
  return text.replace(/\d(?:[^\dA-Za-z]{0,3}\d){12,}[^]*?(?=$|\n)/g, (run) => {
    const at = [...run.matchAll(/\d/g)].map((m) => m.index);
    const digits = at.map((i) => run[i]).join("");
    let out = "";
    let from = 0;
    for (let i = 0; i < digits.length; i++) {
      const n = cardLength(digits.slice(i));
      // The card's own digits must sit together, not be collected from across a sentence.
      if (n && wholeGroups && (/\d/.test(run[at[i] - 1] ?? "") || /\d/.test(run[at[i + n - 1] + 1] ?? ""))) continue;
      if (!n || /[A-Za-z]|[^\d]{4,}/.test(run.slice(at[i], at[i + n - 1]))) continue;
      out += run.slice(from, at[i]) + LABEL;
      from = at[i + n - 1] + 1;
      from += AFTER.exec(run.slice(from))?.[0].length ?? 0;
      while (i + 1 < digits.length && at[i + 1] < from) i++;
    }
    return out + run.slice(from);
  });
}
