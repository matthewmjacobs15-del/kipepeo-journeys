import { createServiceClient, jsonResponse, requirePost } from "../_shared/http.ts";

type EnquiryInput = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  country?: unknown;
  destination?: unknown;
  style?: unknown;
  date?: unknown;
  travelers?: unknown;
  message?: unknown;
  website?: unknown;
};

const textField = (value: unknown, maxLength: number) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

Deno.serve(async (request) => {
  const methodError = requirePost(request);
  if (methodError) return methodError;

  let input: EnquiryInput;
  try {
    input = await request.json();
  } catch {
    return jsonResponse(request, { error: "Invalid request body." }, 400);
  }

  if (input.website) {
    return jsonResponse(request, { error: "Please review the form and try again." }, 400);
  }

  const name = textField(input.name, 120);
  const email = textField(input.email, 254).toLowerCase();
  const phone = textField(input.phone, 40);
  const country = textField(input.country, 100);
  const destination = textField(input.destination, 100);
  const travelStyle = textField(input.style, 100);
  const travelers = textField(input.travelers, 40);
  const message = textField(input.message, 3000);
  const preferredDate = textField(input.date, 10);

  if (
    name.length < 2 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    (preferredDate && !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate))
  ) {
    return jsonResponse(request, { error: "Enter a valid name and email address." }, 400);
  }

  const supabase = createServiceClient();
  const { error } = await supabase.from("enquiries").insert({
    name,
    email,
    phone,
    country,
    destination,
    travel_style: travelStyle,
    preferred_date: preferredDate || null,
    travelers,
    message,
  });

  if (error) {
    return jsonResponse(request, { error: "We could not save your enquiry. Please try again." }, 500);
  }

  return jsonResponse(request, { message: "Your enquiry was received. Our team will be in touch." }, 201);
});
