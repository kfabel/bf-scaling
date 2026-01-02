
const hashPassword = async (input: string): Promise<string> => {
  const encoder = new TextEncoder();
  const pepper = "cajovna-2025-";

  const data = encoder.encode(pepper + input);

  const hash = await crypto.subtle.digest("SHA-256", data);
  const hexString = Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  return hexString;
}

export default hashPassword;
