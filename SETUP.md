# Kipepeo Journeys setup

The site remains usable as a static preview. Enquiries, live availability, payment, uploaded gallery media and admin changes require a Supabase project. Payment also requires a Flutterwave account. These services are not live until you configure and deploy them.

## Quick path: enable admin access without the terminal

This gets the secure dashboard ready to manage site content; online bookings and payments need the additional deployment steps below.

1. Create a Supabase project.
2. In the Supabase dashboard, open **SQL Editor**, create a query, paste the contents of `supabase/migrations/20261224100000_tourism_platform.sql`, and run it.
3. In `supabase-config.js`, enter your project's **Project URL** and **publishable/anon key** as shown below. These are the public browser values, not the service-role key.
4. In Supabase, open **Authentication → Users** and create your admin account. Confirm its email if Supabase requests it.
5. Copy that user's UUID. In **SQL Editor**, run this query with the UUID substituted:

   ```sql
   insert into public.admin_users (user_id)
   values ('AUTH_USER_UUID');
   ```

6. In VS Code, open `index.html` with Live Server, then go to `http://localhost:5500/admin.html` (use the actual Live Server port if different) and sign in with the account you created. If you need to set or change the password, use **Forgot your password?** and follow the email link.

Do not share your password or service-role key. The dashboard only permits the one admin account registered in `admin_users`.

## 1. Run the website locally

Open the `Tourism` folder in Visual Studio Code and start **Live Server** from `index.html`. Use the HTTP address Live Server provides; opening the HTML files as `file://` does not work for Supabase requests.

## 2. Create and connect Supabase

1. Create a Supabase project and install the Supabase CLI.
2. From this project folder, authenticate and link the project:

   ```powershell
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   ```

3. Apply the database schema and sample content:

   ```powershell
   supabase db push
   ```

   The migration seeds example journeys and clearly marked sample accommodations. It intentionally creates no departure dates; add real dates and seat capacity in the dashboard before accepting bookings.

4. In `supabase-config.js`, set the project URL and **publishable/anon key**:

   ```js
   window.KIPEPEO_PUBLIC_CONFIG = {
     url: "https://YOUR_PROJECT_REF.supabase.co",
     anonKey: "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY",
   };
   ```

   This key is intended for browser use and is protected by the migration's row-level security policies. **Never place a service-role key or a Flutterwave secret in this file.**

## 3. Deploy the Edge Functions

Deploy each function from the project folder:

```powershell
supabase functions deploy create-booking-checkout
supabase functions deploy verify-flutterwave-payment
supabase functions deploy flutterwave-webhook
supabase functions deploy submit-enquiry
```

Set the exact site origins allowed to call the functions. For local Live Server, use its actual origin (commonly port `5500`). Add the production origin when the site is hosted. The **first** origin is used as the payment-return URL:

```powershell
supabase secrets set SITE_ORIGINS="http://127.0.0.1:5500,http://localhost:5500"
```

Supabase provides the project URL and service-role key to its Edge Function runtime. Keep those server credentials in Supabase; do not copy them into the website.

## 4. Configure Flutterwave

1. Use Flutterwave test-mode credentials while validating the checkout.
2. Add the secret API key and webhook secret hash as Supabase function secrets. Keep the values private and enter them only in your own terminal or provider dashboard:

   ```powershell
   supabase secrets set FLW_SECRET_KEY="YOUR_PRIVATE_TEST_OR_LIVE_KEY" FLW_SECRET_HASH="YOUR_WEBHOOK_SECRET_HASH"
   ```

3. In Flutterwave's dashboard, configure the webhook URL:

   `https://YOUR_PROJECT_REF.supabase.co/functions/v1/flutterwave-webhook`

   Use the same webhook secret hash that you set as `FLW_SECRET_HASH`.
4. Before going live, confirm the account supports USD settlement/charges, use live credentials, set the production site origin first, and test a complete payment and webhook round trip.

The browser return page never treats a redirect as proof of payment. The Edge Function verifies the transaction with Flutterwave and checks its reference, currency and amount before confirming the booking. A successful payment that cannot reserve seats is left for team review rather than silently overbooking.

## 5. Create the single admin account

1. In Supabase Authentication, create the first user from the dashboard. Public admin sign-up is not enabled.
2. Copy that user's Auth UUID and run this in the Supabase SQL editor:

   ```sql
   insert into public.admin_users (user_id)
   values ('AUTH_USER_UUID');
   ```

3. Open `admin.html` on the same hosted site and sign in with that account.
4. Add future departures and seat capacity under **Departures** to enable instant package booking. Manage package prices ($700–$800 per person), accommodation listings, gallery uploads and editable site text from the dashboard.

The admin interface is not the security boundary: database row-level security and storage policies enforce admin access. The public site can read only active listings and cannot read booking or enquiry records.

## 6. Before publishing

- Replace the example email, phone, company story, images and sample accommodation details with accurate business information and media you have permission to publish.
- Review every sample itinerary, price, inclusion and accommodation rate. Package rates are restricted to the requested $700–$800 per person range; confirm whether these are viable real offers before accepting payment.
- Set production `SITE_ORIGINS`, deploy the current functions, and configure the production Flutterwave webhook before enabling live checkout.
- Test enquiries, admin login, departure availability, seat limits, test payments, payment-return verification and webhook processing end to end.
- If Supabase is not configured, the pages explain that online forms have not been sent and booking is unavailable; no demo submission is reported as successful.
