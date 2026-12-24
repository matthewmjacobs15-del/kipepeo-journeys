export type BookingPayment = {
  id: string;
  tx_ref: string;
  total_usd: number;
  currency: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
};

export async function verifyFlutterwaveTransaction(
  transactionId: string,
  booking: BookingPayment,
) {
  const secretKey = Deno.env.get("FLW_SECRET_KEY");
  if (!secretKey) {
    throw new Error("Flutterwave is not configured on the server.");
  }

  const response = await fetch(
    `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/verify`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
    },
  );
  if (!response.ok) {
    throw new Error("Flutterwave could not verify this payment.");
  }

  const result = await response.json();
  const transaction = result?.data;
  if (
    result?.status !== "success" ||
    transaction?.status !== "successful" ||
    transaction?.tx_ref !== booking.tx_ref ||
    transaction?.currency !== booking.currency ||
    Number(transaction?.amount) !== Number(booking.total_usd)
  ) {
    return null;
  }

  return transaction;
}

export function isValidFlutterwaveSignature(rawBody: string, signature: string) {
  const secretHash = Deno.env.get("FLW_SECRET_HASH");
  if (!secretHash) {
    throw new Error("Flutterwave webhook signing secret is not configured.");
  }

  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secretHash),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  ).then(async (key) => {
    const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
    const expected = btoa(String.fromCharCode(...new Uint8Array(digest)));
    if (expected.length !== signature.length) {
      return false;
    }

    let difference = 0;
    for (let index = 0; index < expected.length; index += 1) {
      difference |= expected.charCodeAt(index) ^ signature.charCodeAt(index);
    }
    return difference === 0;
  });
}

