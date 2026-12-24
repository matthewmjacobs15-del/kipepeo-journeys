import { createServiceClient, jsonResponse, requirePost } from "../_shared/http.ts";

type CheckoutRequest = {
  packageSlug?: unknown;
  departureId?: unknown;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  travelers?: unknown;
  website?: unknown;
};

Deno.serve(async (request) => {
  const methodError = requirePost(request);
  if (methodError) return methodError;

  let input: CheckoutRequest;
  try {
    input = await request.json();
  } catch {
    return jsonResponse(request, { error: "Invalid request body." }, 400);
  }

  if (input.website) {
    return jsonResponse(request, { error: "Please review the form and try again." }, 400);
  }
  if (
    typeof input.packageSlug !== "string" ||
    !/^[a-z0-9-]{2,60}$/.test(input.packageSlug) ||
    typeof input.departureId !== "string" ||
    !/^[0-9a-f-]{36}$/i.test(input.departureId) ||
    typeof input.name !== "string" ||
    typeof input.email !== "string" ||
    typeof input.phone !== "string" ||
    !Number.isInteger(input.travelers)
  ) {
    return jsonResponse(request, { error: "Complete the required booking details." }, 400);
  }

  const customerName = input.name.trim();
  const customerEmail = input.email.trim().toLowerCase();
  const customerPhone = input.phone.trim();
  const travelers = Number(input.travelers);
  if (
    customerName.length < 2 ||
    customerName.length > 120 ||
    customerEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
    customerPhone.length > 40 ||
    travelers < 1 ||
    travelers > 10
  ) {
    return jsonResponse(request, { error: "Check your name, email and traveler count." }, 400);
  }

  const siteOrigin = Deno.env.get("SITE_ORIGINS")?.split(",")[0]?.trim();
  const flutterwaveKey = Deno.env.get("FLW_SECRET_KEY");
  if (!siteOrigin || !flutterwaveKey) {
    return jsonResponse(request, { error: "Online checkout is not configured yet." }, 503);
  }

  const txRef = `KJ-${crypto.randomUUID()}`;
  const supabase = createServiceClient();
  const { data: reservations, error: reserveError } = await supabase.rpc("reserve_booking", {
    p_package_slug: input.packageSlug,
    p_departure_id: input.departureId,
    p_customer_name: customerName,
    p_customer_email: customerEmail,
    p_customer_phone: customerPhone,
    p_travelers: travelers,
    p_tx_ref: txRef,
  });

  if (reserveError || !reservations?.[0]) {
    return jsonResponse(
      request,
      { error: reserveError?.message ?? "No seats are available for this departure." },
      409,
    );
  }

  const reservation = reservations[0];
  try {
    const paymentResponse = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${flutterwaveKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tx_ref: reservation.booking_tx_ref,
        amount: Number(reservation.amount),
        currency: reservation.currency,
        redirect_url: `${siteOrigin.replace(/\/$/, "")}/payment-return.html`,
        customer: {
          name: customerName,
          email: customerEmail,
          phonenumber: customerPhone,
        },
        customizations: {
          title: "Kipepeo Journeys",
          description: reservation.package_name,
        },
      }),
    });

    const paymentResult = await paymentResponse.json();
    const checkoutUrl = paymentResult?.data?.link;
    if (
      !paymentResponse.ok ||
      paymentResult?.status !== "success" ||
      typeof checkoutUrl !== "string" ||
      !checkoutUrl.startsWith("https://checkout.flutterwave.com/")
    ) {
      await supabase.rpc("release_booking", { p_tx_ref: reservation.booking_tx_ref });
      return jsonResponse(request, { error: "Checkout could not be started. Please try again." }, 502);
    }

    return jsonResponse(request, {
      checkoutUrl,
      bookingReference: reservation.booking_tx_ref,
      holdExpiresAt: reservation.hold_expires_at,
    });
  } catch {
    await supabase.rpc("release_booking", { p_tx_ref: reservation.booking_tx_ref });
    return jsonResponse(request, { error: "Payment service is temporarily unavailable." }, 502);
  }
});
