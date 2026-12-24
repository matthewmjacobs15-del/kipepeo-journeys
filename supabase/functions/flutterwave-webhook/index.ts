import { createServiceClient } from "../_shared/http.ts";
import { isValidFlutterwaveSignature, verifyFlutterwaveTransaction } from "../_shared/flutterwave.ts";

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return new Response("Method not allowed.", { status: 405 });
  }

  const signature = request.headers.get("flutterwave-signature");
  if (!signature) {
    return new Response("Missing signature.", { status: 401 });
  }

  const rawBody = await request.text();
  try {
    if (!await isValidFlutterwaveSignature(rawBody, signature)) {
      return new Response("Invalid signature.", { status: 401 });
    }
  } catch {
    return new Response("Webhook signing is not configured.", { status: 503 });
  }

  let event: { event?: unknown; data?: { id?: unknown; tx_ref?: unknown; status?: unknown } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response("Invalid event body.", { status: 400 });
  }

  if (event.event !== "charge.completed" || event.data?.status !== "successful") {
    return new Response("Event acknowledged.", { status: 200 });
  }
  if (
    (typeof event.data.id !== "string" && typeof event.data.id !== "number") ||
    typeof event.data.tx_ref !== "string"
  ) {
    return new Response("Incomplete payment event.", { status: 400 });
  }

  const supabase = createServiceClient();
  const { data: booking, error } = await supabase
    .from("bookings")
    .select("id,tx_ref,total_usd,currency,customer_name,customer_email,customer_phone")
    .eq("tx_ref", event.data.tx_ref)
    .maybeSingle();

  if (error) {
    return new Response("Could not look up the booking.", { status: 500 });
  }
  if (!booking) {
    return new Response("Booking reference not found.", { status: 404 });
  }

  try {
    const transaction = await verifyFlutterwaveTransaction(String(event.data.id), booking);
    if (!transaction) {
      return new Response("Transaction did not pass verification.", { status: 400 });
    }

    const { error: confirmError } = await supabase.rpc("confirm_booking_payment", {
      p_tx_ref: booking.tx_ref,
      p_transaction_id: String(transaction.id),
    });
    if (confirmError) {
      return new Response("Payment requires manual review.", { status: 500 });
    }

    return new Response("Payment processed.", { status: 200 });
  } catch {
    return new Response("Payment verification failed.", { status: 502 });
  }
});
