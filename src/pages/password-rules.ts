/** "" when the new password is fine to send, else what to fix. The API checks it again, breached passwords too. */
export function newPasswordProblem(password: string, confirm: string): string {
  if (password.length < 8) return "Use at least 8 characters.";
  if (password.length > 128) return "Use at most 128 characters.";
  if (password !== confirm) return "The two passwords don't match.";
  return "";
}
