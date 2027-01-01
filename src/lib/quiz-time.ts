/** The real current time in Sri Lanka, in the same "YYYY-MM-DDTHH:MM" form as quiz open and close times. */
export const quizNow = () =>
  new Date()
    .toLocaleString("sv-SE", { timeZone: "Asia/Colombo" })
    .slice(0, 16)
    .replace(" ", "T");
