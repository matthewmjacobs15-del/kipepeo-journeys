import { createServiceClient, jsonResponse, requirePost } from "../_shared/http.ts";
import { verifyFlutterwaveTransaction } from "../_shared/flutterwave.ts";

Deno.serve(async (request) => {
  const methodError = requirePost(request);
  if (methodError) return methodError;

  let input: { transactionId?: unknown; txRef?: unknown };
  try {
    input = await request.json();
  } catch {
    return jsonResponse(request, { error: "Invalid request body." }, 400);
  }

  if (
    (typeof input.transactionId !== "string" && typeof input.transactionId !== "number") ||
    typeof input.txRef !== "string" ||
    !/^KJ-[0-9a-f-]{36}$/i.test(input.txRef)
  ) {
    return jsonResponse(request, { error: "Payment reference is missing or invalid." }, 400);
  }

  const supabase = createServiceClient();
  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select("id,tx_ref,total_usd,currency,customer_name,customer_email,customer_phone")
    .eq("tx_ref", input.txRef)
    .maybeSingle();

  if (bookingError) {
    return jsonResponse(request, { error: "Could not look up the booking." }, 500);
  }
  if (!booking) {
    return jsonResponse(request, { error: "Booking reference was not found." }, 404);
  }

  try {
    const transaction = await verifyFlutterwaveTransaction(String(input.transactionId), booking);
    if (!transaction) {
      return jsonResponse(request, {
        status: "pending",
        message: "We could not confirm this payment yet. Check the payment status or contact the travel team.",
      }, 202);
    }

    const { data: status, error: confirmError } = await supabase.rpc("confirm_booking_payment", {
      p_tx_ref: booking.tx_ref,
      p_transaction_id: String(transaction.id),
    });
    if (confirmError) {
      return jsonResponse(request, {
        status: "payment_review",
        message: "Payment was received, but the booking update needs manual review. Contact the travel team.",
        bookingReference: booking.tx_ref,
      }, 202);
    }

    return jsonResponse(request, {
      status,
      message: status === "confirmed"
        ? "Payment verified. Your trip booking is confirmed."
        : "Payment verified, but the departure needs availability review. The travel team will follow up.",
      bookingReference: booking.tx_ref,
    });
  } catch {
    return jsonResponse(request, { error: "Payment verification is temporarily unavailable." }, 502);
  }
});
