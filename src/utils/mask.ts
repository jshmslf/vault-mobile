export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at < 2) return email;
  const visible = email[0] + '*'.repeat(Math.max(at - 2, 3)) + email[at - 1];
  return visible + email.slice(at);
}

export function maskAccountNumber(value: string): string {
  if (value.length <= 4) return value;
  return '*'.repeat(value.length - 4) + value.slice(-4);
}

export function maskByLabel(label: string | null | undefined, value: string): string {
  const l = (label || '').toLowerCase();
  if (l === 'email') return maskEmail(value);
  if (l === 'account number') return maskAccountNumber(value);
  return value;
}
