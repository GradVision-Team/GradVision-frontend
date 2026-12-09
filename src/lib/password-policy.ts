export function getPasswordErrors(password: string): string[] {
  const errors: string[] = [];

  // Array.from counts Unicode code points, matching Python's len().
  if (Array.from(password).length < 8) {
    errors.push("at least 8 characters");
  }

  if (!/[A-Z]/.test(password)) {
    errors.push("at least one uppercase letter (A-Z)");
  }

  if (!/[0-9]/.test(password)) {
    errors.push("at least one number (0-9)");
  }

  if (!/[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/.test(password)) {
    errors.push(
      "at least one special character (such as !, @, #, or _)",
    );
  }

  const messages: string[] = [];

  if (errors.length > 0) {
    messages.push(
      `Password must contain ${errors.join(", ")}.`,
    );
  }

  if (new TextEncoder().encode(password).length > 72) {
    messages.push("Password must be 72 UTF-8 bytes or fewer.");
  }

  return messages;
}