export function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  return error?.message || fallback;
}
