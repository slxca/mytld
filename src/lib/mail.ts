/**
 * Sender addresses. The whole EMAIL_DOMAIN is verified in Resend, so any local part works:
 *   mailFrom("auth")  → "my.tld <auth@mytld.dev>"
 *   mailFrom("hello", "Luca from my.tld")
 */
const DOMAIN = process.env.EMAIL_DOMAIN ?? "mytld.dev";
const NAME = process.env.EMAIL_FROM_NAME ?? "my.tld";

export function mailFrom(localPart: string, name = NAME): string {
  return `${name} <${localPart}@${DOMAIN}>`;
}
