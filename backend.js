document.addEventListener("DOMContentLoaded", () => {
  const client = window.kipepeoSupabase;
  const formatUsd = (amount) => new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(amount));
  const setFeedback = (element, message, isError = false) => {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("feedback-error", isError);
  };
  const safeUrl = (value) => {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const url = new URL(value, window.location.href);
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch {
      return "";
    }
  };
  const makeElement = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const publicConfigMessage = "Online features are not configured yet. Contact the travel team directly; this form has not been sent.";

  const updateContactDetails = async () => {
    if (!client) return;
    const { data, error } = await client
      .from("site_content")
      .select("content_key,title,body")
      .eq("is_active", true);
    if (error) {
      console.error("Could not load editable site contact details.", error);
      return;
    }
    const settings = new Map((data ?? []).map((item) => [item.content_key, item]));
    document.querySelectorAll("[data-site-content]").forEach((element) => {
      const setting = settings.get(element.dataset.siteContent);
      if (setting) element.textContent = setting.body;
    });
    const email = settings.get("contact_email")?.body;
    const phone = settings.get("contact_phone")?.body;
    const location = settings.get("office_location")?.body;
    if (email) {
      document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
        link.href = `mailto:${email}`;
        if (link.textContent.includes("hello@")) link.textContent = email;
      });
    }
    if (phone) {
      document.querySelectorAll('a[href^="tel:"], a[href*="wa.me/"]').forEach((link) => {
        const digits = phone.replace(/[^\d]/g, "");
        if (link.href.includes("wa.me/")) link.href = `https://wa.me/${digits}`;
        else link.href = `tel:${phone.replace(/[^\d+]/g, "")}`;
        if (link.textContent.includes("+255")) link.textContent = `${phone} ↗`;
      });
    }
    if (location) {
      const locationText = document.querySelector(".contact-detail p");
      if (locationText) locationText.textContent = location;
    }
    if (email && phone && !email.endsWith(".example") && phone.replace(/[^\d]/g, "") !== "255700000000") {
      const placeholderNote = document.querySelector(".contact-placeholder-note");
      if (placeholderNote) placeholderNote.hidden = true;
    }
  };

  const applyPackageToCard = (card, item) => {
    const title = card.querySelector("h3");
    const description = card.querySelector(".tour-card-body > p:not(.card-meta)");
    const image = card.querySelector(".card-image img");
    const price = card.querySelector(".card-bottom strong");
    const meta = card.querySelector(".card-meta");
    const badge = card.querySelector(".duration-badge");
    const bookingLink = `booking.html?package=${encodeURIComponent(item.slug)}`;
    if (title) title.textContent = item.name;
    if (description) description.textContent = item.description;
    if (image && safeUrl(item.image_url)) image.src = safeUrl(item.image_url);
    if (price) price.textContent = formatUsd(item.price_usd);
    if (meta) meta.textContent = `${(item.destinations ?? []).join(" · ")}${item.category ? ` · ${item.category}` : ""}`;
    if (badge) badge.textContent = `${item.duration_days} DAYS`;
    const enquire = card.querySelector(".card-enquire");
    if (enquire) {
      enquire.href = bookingLink;
      enquire.textContent = "Choose a departure ↗";
    }
    const arrow = card.querySelector(".card-bottom .round-arrow");
    if (arrow) {
      arrow.href = bookingLink;
      arrow.setAttribute("aria-label", `Choose a departure for ${item.name}`);
    }
    const cardImageLink = card.querySelector(".card-image");
    if (cardImageLink) cardImageLink.href = `tour.html?id=${encodeURIComponent(item.slug)}`;
  };

  const packageCategoryFilters = (item) => {
    const category = `${item.category} ${(item.destinations ?? []).join(" ")}`.toLowerCase();
    const filters = [];
    if (/safari|wildlife|private/.test(category)) filters.push("safari");
    if (/family/.test(category)) filters.push("family");
    if (/mountain|trek|kilimanjaro/.test(category)) filters.push("mountain");
    if (/beach|island|zanzibar/.test(category)) filters.push("beach");
    return filters.join(" ");
  };
  const renderPackageCard = (item) => {
    const card = makeElement("article", "tour-card");
    card.id = item.slug;
    card.dataset.category = packageCategoryFilters(item);
    const imageLink = makeElement("a", "card-image");
    imageLink.href = `tour.html?id=${encodeURIComponent(item.slug)}`;
    const image = makeElement("img");
    image.src = safeUrl(item.image_url) || "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=900&q=85";
    image.alt = item.name;
    const label = makeElement("span", "image-label", item.category.toUpperCase());
    const duration = makeElement("span", "duration-badge", `${item.duration_days} DAYS`);
    imageLink.append(image, label, duration);
    const body = makeElement("div", "tour-card-body");
    body.append(
      makeElement("p", "card-meta", (item.destinations ?? []).join(" · ")),
      makeElement("h3", "", item.name),
      makeElement("p", "", item.description),
    );
    const highlights = makeElement("div", "tour-highlights");
    (item.destinations ?? []).slice(0, 3).forEach((destination) => highlights.append(makeElement("span", "", destination)));
    body.append(highlights);
    const bottom = makeElement("div", "card-bottom");
    const price = makeElement("span");
    price.append(document.createTextNode("From "), makeElement("strong", "", formatUsd(item.price_usd)), makeElement("small", "", " / person"));
    bottom.append(price);
    const bookingLink = makeElement("a", "round-arrow", "↗");
    bookingLink.href = `booking.html?package=${encodeURIComponent(item.slug)}`;
    bookingLink.setAttribute("aria-label", `Check dates for ${item.name}`);
    bottom.append(bookingLink);
    const detailLink = makeElement("a", "card-enquire", "View full journey details ↗");
    detailLink.href = `tour.html?id=${encodeURIComponent(item.slug)}`;
    const bookingTextLink = makeElement("a", "card-enquire", "Choose a departure →");
    bookingTextLink.href = `booking.html?package=${encodeURIComponent(item.slug)}`;
    body.append(bottom, detailLink, bookingTextLink);
    card.append(imageLink, body);
    return card;
  };

  const updatePackageListings = async () => {
    if (!client) return;
    const { data, error } = await client
      .from("packages")
      .select("slug,name,category,description,duration_days,destinations,price_usd,image_url,is_active")
      .eq("is_active", true)
      .order("created_at");
    if (error) {
      console.error("Could not load active journey listings.", error);
      return;
    }
    const activePackages = data ?? [];
    const tourList = document.querySelector("#tour-list");
    if (tourList) {
      tourList.replaceChildren();
      activePackages.forEach((item) => tourList.append(renderPackageCard(item)));
      const filterStatus = document.querySelector(".filter-status");
      if (filterStatus) filterStatus.textContent = `Showing ${activePackages.length} ${activePackages.length === 1 ? "journey" : "journeys"}.`;
      if (!activePackages.length) tourList.append(makeElement("p", "empty-state", "No journeys are currently published. Please contact the travel team."));
    }
    const activeSlugs = new Set(activePackages.map((item) => item.slug));
    document.querySelectorAll(".tour-grid:not(#tour-list) .tour-card").forEach((card) => {
      const link = card.querySelector('a[href^="tours.html#"]');
      if (!link) return;
      const slug = link.getAttribute("href").split("#")[1];
      const item = activePackages.find((packageItem) => packageItem.slug === slug);
      card.hidden = !activeSlugs.has(slug);
      if (item) applyPackageToCard(card, item);
    });

    const detail = document.querySelector("#tour-detail");
    if (detail) {
      const slug = new URLSearchParams(window.location.search).get("id");
      const item = (data ?? []).find((packageItem) => packageItem.slug === slug);
      if (item) {
        const layout = detail.querySelector(".tour-detail-layout");
        layout.hidden = false;
        document.title = `${item.name} | Kipepeo Journeys`;
        detail.querySelector("#detail-title").textContent = item.name;
        detail.querySelector("#detail-category").textContent = item.category;
        detail.querySelector("#detail-location").textContent = (item.destinations ?? []).join(" · ");
        detail.querySelector("#detail-duration").textContent = `${item.duration_days} days`;
        detail.querySelector("#detail-places").textContent = (item.destinations ?? []).join(" · ");
        detail.querySelector("#detail-style").textContent = item.category;
        detail.querySelector("#detail-price").textContent = formatUsd(item.price_usd);
        detail.querySelector("#detail-description").textContent = item.description;
        detail.querySelector("#detail-accommodation").textContent = "Accommodation is selected with the travel team based on your dates, preferences and availability.";
        const image = detail.querySelector("#detail-image");
        if (safeUrl(item.image_url)) image.src = safeUrl(item.image_url);
        image.alt = item.name;

        const itinerary = detail.querySelector("#detail-itinerary");
        itinerary.replaceChildren();
        const itineraryNote = makeElement("li", "", "A day-by-day itinerary will be prepared with your trip specialist.");
        itinerary.append(itineraryNote);
        [["included", "Service inclusions are listed in your personalized itinerary."], ["excluded", "Items not listed in your personalized itinerary are not included."]]
          .forEach(([listName, text]) => {
            const list = detail.querySelector(`#detail-${listName}`);
            list.replaceChildren(makeElement("li", "", text));
          });
        const bookLink = detail.querySelector("#detail-book-link");
        bookLink.href = `booking.html?package=${encodeURIComponent(item.slug)}`;
        const enquiry = detail.querySelector("#tour-enquiry-form");
        enquiry.dataset.packageName = item.name;
        const enquireLink = detail.querySelector(".detail-contact-link");
        enquireLink.href = `contact.html?tour=${encodeURIComponent(item.name)}`;
      }
    }
  };

  const renderStay = (stay) => {
    const article = makeElement("article", "tour-card");
    const imageLink = makeElement("a", "card-image");
    imageLink.href = `contact.html?stay=${encodeURIComponent(stay.name)}`;
    const image = makeElement("img");
    image.src = safeUrl(stay.image_url) || "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=85";
    image.alt = `${stay.name} in ${stay.region}`;
    imageLink.append(image, makeElement("span", "image-label", stay.region.toUpperCase()));
    const body = makeElement("div", "tour-card-body");
    body.append(
      makeElement("p", "card-meta", `${stay.is_sample ? "SAMPLE LISTING" : "ACCOMMODATION"} · ${stay.accommodation_type.toUpperCase()}`),
      makeElement("h3", "", stay.name),
      makeElement("p", "", stay.description),
    );
    const amenities = makeElement("div", "stay-amenities");
    (stay.amenities ?? []).forEach((amenity) => amenities.append(makeElement("span", "", amenity)));
    body.append(amenities);
    const bottom = makeElement("div", "card-bottom");
    const rate = makeElement("span");
    rate.append(document.createTextNode(stay.is_sample ? "Sample from " : "From "));
    rate.append(makeElement("strong", "", stay.price_from_usd == null ? "Ask us" : formatUsd(stay.price_from_usd)));
    if (stay.price_from_usd != null) rate.append(makeElement("small", "", " / night"));
    bottom.append(rate);
    const arrow = makeElement("a", "round-arrow", "↗");
    arrow.href = imageLink.href;
    arrow.setAttribute("aria-label", `Enquire about ${stay.name}`);
    bottom.append(arrow);
    const enquire = makeElement("a", "card-enquire");
    enquire.href = imageLink.href;
    enquire.append(document.createTextNode("Ask about this stay "), makeElement("span", "", "→"));
    body.append(bottom, enquire);
    if (safeUrl(stay.website_url)) {
      const propertyLink = makeElement("a", "card-enquire", "Visit property website ↗");
      propertyLink.href = safeUrl(stay.website_url);
      propertyLink.target = "_blank";
      propertyLink.rel = "noopener noreferrer";
      body.append(propertyLink);
    }
    article.append(imageLink, body);
    return article;
  };

  const updateStays = async () => {
    const list = document.querySelector("#stay-list");
    if (!client || !list) return;
    const { data, error } = await client
      .from("accommodations")
      .select("slug,name,region,accommodation_type,description,amenities,price_from_usd,image_url,is_sample")
      .eq("is_active", true)
      .order("created_at");
    if (error) {
      console.error("Could not load accommodation listings.", error);
      return;
    }
    const disclaimer = document.querySelector("#stay-disclaimer");
    if (disclaimer) {
      disclaimer.textContent = data?.some((stay) => stay.is_sample)
        ? "Listings marked SAMPLE and their rates are placeholders. All properties are subject to confirmation; contact us for current availability."
        : "Accommodation listings are informational and do not guarantee live room availability or rates. Contact us for a tailored quote.";
    }
    list.replaceChildren();
    if (!data?.length) {
      list.append(makeElement("p", "empty-state", "No accommodation listings are published yet. Contact us for suggestions."));
      return;
    }
    data.forEach((stay) => list.append(renderStay(stay)));
  };

  const updateGallery = async () => {
    const gallery = document.querySelector("#media-gallery");
    if (!client || !gallery) return;
    const { data, error } = await client
      .from("gallery_items")
      .select("id,media_type,title,caption,storage_path,external_url,sort_order")
      .eq("is_active", true)
      .order("sort_order")
      .order("created_at");
    if (error) {
      console.error("Could not load the media gallery.", error);
      setFeedback(document.querySelector("#gallery-status"), "Gallery media could not be loaded. Please try again later.", true);
      return;
    }
    const disclaimer = document.querySelector("#gallery-disclaimer");
    if (disclaimer) disclaimer.textContent = "Photos and video published here are managed by the Kipepeo Journeys team.";
    gallery.replaceChildren();
    if (!data?.length) {
      gallery.append(makeElement("p", "empty-state", "The travel team has not published any gallery media yet."));
      return;
    }
    data.forEach((item) => {
      const mediaUrl = item.storage_path
        ? client.storage.from("site-media").getPublicUrl(item.storage_path).data.publicUrl
        : safeUrl(item.external_url);
      if (!mediaUrl) return;
      const figure = makeElement("figure", "media-card");
      const media = item.media_type === "video" ? makeElement("video") : makeElement("img");
      media.src = mediaUrl;
      if (item.media_type === "video") {
        media.controls = true;
        media.preload = "metadata";
        media.setAttribute("aria-label", item.title);
      } else {
        media.alt = item.title;
        media.loading = "lazy";
      }
      const caption = makeElement("figcaption");
      caption.append(makeElement("small", "", item.media_type.toUpperCase()), makeElement("strong", "", item.title));
      if (item.caption) caption.append(makeElement("span", "", item.caption));
      figure.append(media, caption);
      gallery.append(figure);
    });
  };

  const showBookingSelection = (bookingForm, packages, packageSelect, departureSelect) => {
    const status = document.querySelector("#booking-status");
    const feedback = document.querySelector("#booking-feedback");
    const submit = document.querySelector("#booking-submit");
    const total = document.querySelector("#booking-total strong");
    let departureRequest = 0;
    const updateAmount = () => {
      const selectedPackage = packages.find((item) => item.slug === packageSelect.value);
      const travelers = Number(bookingForm.elements.travelers.value);
      total.textContent = selectedPackage
        ? `${formatUsd(selectedPackage.price_usd)} / person${travelers ? ` · ${formatUsd(selectedPackage.price_usd * travelers)} total` : ""}`
        : "Select a journey";
      submit.disabled = !client || !selectedPackage || !departureSelect.value || !travelers;
    };
    const loadDepartures = async () => {
      const requestNumber = ++departureRequest;
      departureSelect.replaceChildren(new Option("Loading dates…", ""));
      departureSelect.disabled = true;
      submit.disabled = true;
      const selectedPackage = packages.find((item) => item.slug === packageSelect.value);
      if (!selectedPackage) {
        departureSelect.replaceChildren(new Option("Choose a journey first", ""));
        updateAmount();
        return;
      }
      let data;
      let error;
      try {
        ({ data, error } = await client.rpc("get_public_departures", { p_package_slug: selectedPackage.slug }));
      } catch (requestError) {
        if (requestNumber !== departureRequest) return;
        departureSelect.replaceChildren(new Option("Departures could not be loaded", ""));
        setFeedback(feedback, "We couldn't check departure availability. Please refresh or contact the travel team.", true);
        console.error("Could not load available departures.", requestError);
        updateAmount();
        return;
      }
      if (requestNumber !== departureRequest) return;
      if (error) {
        departureSelect.replaceChildren(new Option("Departures could not be loaded", ""));
        setFeedback(feedback, "We couldn't check departure availability. Please refresh or contact the travel team.", true);
        console.error("Could not load available departures.", error);
        updateAmount();
        return;
      }
      departureSelect.replaceChildren(new Option(data?.length ? "Choose an available date" : "No available dates", ""));
      (data ?? []).forEach((departure) => {
        const dateLabel = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" })
          .format(new Date(`${departure.starts_on}T00:00:00Z`));
        departureSelect.append(new Option(`${dateLabel} · ${departure.seats_remaining} seat${departure.seats_remaining === 1 ? "" : "s"}`, departure.departure_id));
      });
      departureSelect.disabled = !data?.length;
      setFeedback(status, data?.length
        ? "Choose an available departure. Inventory is checked again before checkout."
        : "No bookable dates are currently listed. Send an enquiry to ask about another date.");
      updateAmount();
    };
    packageSelect.addEventListener("change", () => {
      setFeedback(feedback, "");
      loadDepartures();
    });
    departureSelect.addEventListener("change", updateAmount);
    bookingForm.elements.travelers.addEventListener("change", updateAmount);
    loadDepartures();
    bookingForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!client) {
        setFeedback(feedback, publicConfigMessage, true);
        return;
      }
      if (!bookingForm.reportValidity()) return;
      submit.disabled = true;
      submit.textContent = "Starting secure checkout…";
      setFeedback(feedback, "Your places are being checked and held for up to 20 minutes.");
      const formData = new FormData(bookingForm);
      const selectedPackage = packages.find((item) => item.slug === String(formData.get("package")));
      try {
        const { data, error } = await client.functions.invoke("create-booking-checkout", {
          body: {
            packageSlug: selectedPackage.slug,
            departureId: formData.get("departure"),
            name: formData.get("name"),
            email: formData.get("email"),
            phone: formData.get("phone") || "",
            travelers: Number(formData.get("travelers")),
            website: formData.get("website") || "",
          },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        if (typeof data?.checkoutUrl !== "string" || !data.checkoutUrl.startsWith("https://checkout.flutterwave.com/")) {
          throw new Error("Secure checkout did not return a valid payment link.");
        }
        window.location.assign(data.checkoutUrl);
      } catch (error) {
        console.error("Could not start the booking checkout.", error);
        setFeedback(feedback, error.message || "Checkout could not be started. Please contact the travel team.", true);
        submit.disabled = false;
        submit.innerHTML = 'Continue to secure checkout <span>↗</span>';
      }
    });
    updateAmount();
  };

  const initializeBooking = async () => {
    const form = document.querySelector("#booking-form");
    if (!form) return;
    const status = document.querySelector("#booking-status");
    const packageSelect = form.elements.package;
    const departureSelect = form.elements.departure;
    if (!client) {
      packageSelect.replaceChildren(new Option("Online booking is not configured", ""));
      departureSelect.replaceChildren(new Option("Contact us for available dates", ""));
      setFeedback(status, publicConfigMessage, true);
      return;
    }
    const { data, error } = await client
      .from("packages")
      .select("slug,name,price_usd")
      .eq("is_active", true)
      .order("name");
    if (error) {
      packageSelect.replaceChildren(new Option("Journeys could not be loaded", ""));
      setFeedback(status, "Online booking is unavailable right now. Please contact the travel team.", true);
      console.error("Could not load active packages for booking.", error);
      return;
    }
    const packages = data ?? [];
    packageSelect.replaceChildren(new Option(packages.length ? "Choose a journey" : "No journeys are available", ""));
    packages.forEach((item) => packageSelect.append(new Option(`${item.name} · ${formatUsd(item.price_usd)} / person`, item.slug)));
    const requestedPackage = new URLSearchParams(window.location.search).get("package");
    if (requestedPackage && packages.some((item) => item.slug === requestedPackage)) packageSelect.value = requestedPackage;
    showBookingSelection(form, packages, packageSelect, departureSelect);
  };

  const initializeEnquiryForms = () => {
    const forms = [...document.querySelectorAll("#enquiry-form, #tour-enquiry-form")];
    forms.forEach((form) => {
      const params = new URLSearchParams(window.location.search);
      const tourName = form.dataset.packageName || params.get("tour") || "";
      const stayName = params.get("stay") || "";
      const message = form.elements.message;
      if (message && tourName) message.value = `I'm interested in the ${tourName} journey. `;
      if (message && stayName) message.value = `I'm interested in accommodation: ${stayName}. `;
      if (!client) {
        const disclaimer = form.querySelector(".form-disclaimer");
        if (disclaimer) disclaimer.textContent = publicConfigMessage;
      }
      if (form.id === "enquiry-form" && !form.elements.website) {
        const trap = document.createElement("input");
        trap.className = "website-field";
        trap.name = "website";
        trap.type = "text";
        trap.tabIndex = -1;
        trap.autocomplete = "off";
        trap.setAttribute("aria-hidden", "true");
        form.append(trap);
      }
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const feedback = form.querySelector(".form-feedback");
        if (!client) {
          setFeedback(feedback, publicConfigMessage, true);
          return;
        }
        if (!form.reportValidity()) return;
        const fields = new FormData(form);
        const enquiry = {
          name: fields.get("name"),
          email: fields.get("email"),
          phone: fields.get("phone") || "",
          country: fields.get("country") || "",
          destination: fields.get("destination") || "",
          style: fields.get("style") || (tourName ? `Package: ${tourName}` : ""),
          date: fields.get("date") || "",
          travelers: fields.get("travelers") || "",
          message: fields.get("message") || "",
          website: fields.get("website") || "",
        };
        const button = form.querySelector('[type="submit"]');
        button.disabled = true;
        setFeedback(feedback, "Sending your enquiry securely…");
        try {
          const { data, error } = await client.functions.invoke("submit-enquiry", { body: enquiry });
          if (error) throw error;
          if (data?.error) throw new Error(data.error);
          setFeedback(feedback, data?.message || "Your enquiry was received. Our team will be in touch.");
          form.reset();
          if (message && tourName) message.value = `I'm interested in the ${tourName} journey. `;
          if (message && stayName) message.value = `I'm interested in accommodation: ${stayName}. `;
        } catch (error) {
          console.error("Could not submit the trip enquiry.", error);
          setFeedback(feedback, error.message || "Your enquiry could not be sent. Please contact us by email or phone.", true);
        } finally {
          button.disabled = false;
        }
      });
    });
  };

  const initializePaymentReturn = async () => {
    const title = document.querySelector("#payment-title");
    if (!title) return;
    const message = document.querySelector("#payment-message");
    const reference = document.querySelector("#payment-reference");
    const params = new URLSearchParams(window.location.search);
    const txRef = params.get("tx_ref");
    const transactionId = params.get("transaction_id");
    const providerStatus = params.get("status");
    if (!client) {
      title.textContent = "Payment status is not available yet.";
      message.textContent = publicConfigMessage;
      return;
    }
    if (!txRef || !transactionId || providerStatus === "cancelled") {
      title.textContent = providerStatus === "cancelled" ? "Checkout was not completed." : "No completed payment to check.";
      message.textContent = "No payment has been reported as confirmed. If you already paid, contact the travel team with your transaction details.";
      return;
    }
    try {
      const { data, error } = await client.functions.invoke("verify-flutterwave-payment", {
        body: { txRef, transactionId },
      });
      if (error) throw error;
      if (data?.status === "confirmed") {
        title.textContent = "Payment verified. Booking confirmed.";
        message.textContent = data.message;
      } else if (data?.status === "payment_review") {
        title.textContent = "Payment received. Team review needed.";
        message.textContent = data.message;
      } else {
        title.textContent = "Payment has not been confirmed.";
        message.textContent = data?.message || "The provider has not confirmed this payment yet. Please contact the travel team if you believe payment was completed.";
      }
      if (data?.bookingReference) reference.textContent = `Booking reference: ${data.bookingReference}`;
    } catch (error) {
      console.error("Could not verify the returned payment.", error);
      title.textContent = "We couldn't verify the payment yet.";
      message.textContent = error.message || "Please contact the travel team. Do not retry payment until they have checked the transaction.";
    }
  };

  if (!client && document.querySelector("#booking-status")) {
    setFeedback(document.querySelector("#booking-status"), publicConfigMessage, true);
  }
  initializeEnquiryForms();
  updateContactDetails().catch((error) => console.error("Could not load editable site contact details.", error));
  updatePackageListings().catch((error) => console.error("Could not load active journey listings.", error));
  updateStays().catch((error) => {
    console.error("Could not load accommodation listings.", error);
    setFeedback(document.querySelector("#stay-disclaimer"), "Accommodation listings could not be loaded. Please contact the travel team.", true);
  });
  updateGallery().catch((error) => {
    console.error("Could not load the media gallery.", error);
    setFeedback(document.querySelector("#gallery-status"), "Gallery media could not be loaded. Please try again later.", true);
  });
  initializeBooking().catch((error) => {
    console.error("Could not initialize online booking.", error);
    setFeedback(document.querySelector("#booking-status"), "Online booking could not be initialized. Please contact the travel team.", true);
  });
  initializePaymentReturn().catch((error) => {
    console.error("Could not check the payment result.", error);
    const title = document.querySelector("#payment-title");
    if (title) title.textContent = "We couldn't verify the payment yet.";
    setFeedback(document.querySelector("#payment-message"), "Please contact the travel team before attempting payment again.", true);
  });
});
