document.addEventListener("DOMContentLoaded", () => {
  const client = window.kipepeoSupabase;
  const loginPanel = document.querySelector("#admin-login-panel");
  const dashboard = document.querySelector("#admin-dashboard");
  const loginFeedback = document.querySelector("#admin-login-feedback");
  const status = document.querySelector("#admin-status");
  const loginForm = document.querySelector("#admin-login-form");
  const forgotPasswordButton = document.querySelector("#admin-forgot-password");
  const passwordResetForm = document.querySelector("#admin-password-reset-form");
  const passwordResetMode =
    new URLSearchParams(window.location.search).get("mode") === "password-reset" ||
    new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
  const configWarning = document.querySelector("#admin-config-warning");
  const formatUsd = (amount) => new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(amount));
  const setMessage = (target, message, isError = false) => {
    if (!target) return;
    target.textContent = message;
    target.classList.toggle("feedback-error", isError);
  };
  const cell = (row, value) => {
    const item = document.createElement("td");
    item.textContent = value == null ? "" : String(value);
    row.append(item);
    return item;
  };
  const actionButton = (text, action, id, className = "admin-action") => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    button.dataset.adminAction = action;
    button.dataset.rowId = id;
    return button;
  };
  const showDashboard = (signedIn) => {
    loginPanel.hidden = signedIn;
    dashboard.hidden = !signedIn;
  };
  const showPasswordReset = (enabled) => {
    loginForm.hidden = enabled;
    forgotPasswordButton.hidden = enabled;
    passwordResetForm.hidden = !enabled;
  };
  const reportFailure = (message, error) => {
    console.error(message, error);
    setMessage(status, `${message} ${error?.message || "Please try again."}`, true);
  };

  if (!client) {
    configWarning.hidden = false;
    loginForm.querySelector('button[type="submit"]').disabled = true;
    setMessage(loginFeedback, "Supabase is not configured. Dashboard changes are unavailable.", true);
    return;
  }

  const loadBookings = async () => {
    const [bookingsResult, packagesResult, departuresResult] = await Promise.all([
      client.from("bookings").select("id,tx_ref,package_id,departure_id,customer_name,customer_email,travelers,total_usd,status,created_at").order("created_at", { ascending: false }).limit(100),
      client.from("packages").select("id,name"),
      client.from("departures").select("id,starts_on"),
    ]);
    if (bookingsResult.error) throw bookingsResult.error;
    if (packagesResult.error) throw packagesResult.error;
    if (departuresResult.error) throw departuresResult.error;
    const packages = new Map((packagesResult.data ?? []).map((item) => [item.id, item.name]));
    const departures = new Map((departuresResult.data ?? []).map((item) => [item.id, item.starts_on]));
    const list = document.querySelector("#admin-bookings-list");
    list.replaceChildren();
    (bookingsResult.data ?? []).forEach((booking) => {
      const row = document.createElement("tr");
      cell(row, booking.tx_ref);
      const guest = document.createElement("td");
      guest.append(document.createTextNode(booking.customer_name), document.createElement("br"));
      const email = document.createElement("small");
      email.textContent = booking.customer_email;
      guest.append(email);
      row.append(guest);
      cell(row, `${packages.get(booking.package_id) ?? "Journey"} · ${departures.get(booking.departure_id) ?? "Date pending"}`);
      cell(row, booking.travelers);
      cell(row, formatUsd(booking.total_usd));
      const statusCell = document.createElement("td");
      if (booking.status === "confirmed") {
        statusCell.append(makeStatusBadge(booking.status));
      } else {
        const select = document.createElement("select");
        select.className = "admin-status-select";
        select.dataset.adminAction = "booking-status";
        select.dataset.rowId = booking.id;
        ["payment_pending", "payment_review", "expired", "cancelled"].forEach((value) => {
          select.append(new Option(value.replaceAll("_", " "), value));
        });
        select.value = booking.status;
        statusCell.append(select);
      }
      row.append(statusCell);
      list.append(row);
    });
    if (!bookingsResult.data?.length) list.append(emptyRow(6, "No bookings have been recorded."));
  };

  const makeStatusBadge = (value) => {
    const badge = document.createElement("span");
    badge.className = `status-badge status-${value}`;
    badge.textContent = value.replaceAll("_", " ");
    return badge;
  };
  const emptyRow = (columns, text) => {
    const row = document.createElement("tr");
    const item = document.createElement("td");
    item.colSpan = columns;
    item.className = "admin-empty-cell";
    item.textContent = text;
    row.append(item);
    return row;
  };

  const loadEnquiries = async () => {
    const { data, error } = await client
      .from("enquiries")
      .select("id,name,email,destination,travel_style,preferred_date,travelers,message,status,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    const list = document.querySelector("#admin-enquiries-list");
    list.replaceChildren();
    (data ?? []).forEach((enquiry) => {
      const row = document.createElement("tr");
      cell(row, new Date(enquiry.created_at).toLocaleDateString());
      const person = document.createElement("td");
      person.append(document.createTextNode(enquiry.name), document.createElement("br"));
      const email = document.createElement("small");
      email.textContent = enquiry.email;
      person.append(email);
      row.append(person);
      cell(row, [enquiry.destination, enquiry.travel_style].filter(Boolean).join(" · ") || "Not specified");
      const travel = document.createElement("td");
      travel.textContent = [enquiry.preferred_date, enquiry.travelers, enquiry.message].filter(Boolean).join(" · ");
      row.append(travel);
      const statusCell = document.createElement("td");
      const select = document.createElement("select");
      select.className = "admin-status-select";
      select.dataset.adminAction = "enquiry-status";
      select.dataset.rowId = enquiry.id;
      ["new", "in_progress", "replied", "closed"].forEach((value) => select.append(new Option(value.replaceAll("_", " "), value)));
      select.value = enquiry.status;
      statusCell.append(select);
      row.append(statusCell);
      list.append(row);
      if (enquiry.message) {
        const messageRow = document.createElement("tr");
        const messageCell = document.createElement("td");
        messageCell.colSpan = 5;
        messageCell.className = "admin-enquiry-message";
        messageCell.textContent = `Message: ${enquiry.message}`;
        messageRow.append(messageCell);
        list.append(messageRow);
      }
    });
    if (!data?.length) list.append(emptyRow(5, "No enquiries have been received."));
  };

  const loadPackages = async () => {
    const { data, error } = await client.from("packages").select("*").order("name");
    if (error) throw error;
    const list = document.querySelector("#admin-packages-list");
    const departurePackage = document.querySelector('#admin-departure-form select[name="package_id"]');
    list.replaceChildren();
    departurePackage.replaceChildren(new Option("Choose a package", ""));
    (data ?? []).forEach((item) => {
      const row = document.createElement("tr");
      cell(row, item.name);
      cell(row, item.slug);
      cell(row, formatUsd(item.price_usd));
      cell(row, item.is_active ? "Yes" : "No");
      const actions = document.createElement("td");
      actions.append(actionButton("Edit", "edit-package", item.id));
      row.append(actions);
      list.append(row);
      departurePackage.append(new Option(item.name, item.id));
    });
    if (!data?.length) list.append(emptyRow(5, "No packages have been added."));
  };

  const loadDepartures = async () => {
    const [departuresResult, packagesResult] = await Promise.all([
      client.from("departures").select("*").order("starts_on", { ascending: false }),
      client.from("packages").select("id,name"),
    ]);
    if (departuresResult.error) throw departuresResult.error;
    if (packagesResult.error) throw packagesResult.error;
    const packages = new Map((packagesResult.data ?? []).map((item) => [item.id, item.name]));
    const list = document.querySelector("#admin-departures-list");
    list.replaceChildren();
    (departuresResult.data ?? []).forEach((departure) => {
      const row = document.createElement("tr");
      cell(row, packages.get(departure.package_id) ?? "Journey");
      cell(row, `${departure.starts_on} – ${departure.ends_on}`);
      const capacityCell = document.createElement("td");
      const capacity = document.createElement("input");
      capacity.type = "number";
      capacity.min = "1";
      capacity.step = "1";
      capacity.value = departure.capacity;
      capacity.className = "admin-capacity-input";
      capacity.dataset.capacityId = departure.id;
      capacityCell.append(capacity);
      row.append(capacityCell);
      cell(row, departure.is_active ? "Yes" : "No");
      const actions = document.createElement("td");
      actions.append(actionButton(departure.is_active ? "Deactivate" : "Activate", "toggle-departure", departure.id));
      actions.append(actionButton("Save seats", "save-capacity", departure.id));
      row.append(actions);
      list.append(row);
    });
    if (!departuresResult.data?.length) list.append(emptyRow(5, "No departures are listed. Add dates and capacities to enable instant booking."));
  };

  const loadStays = async () => {
    const { data, error } = await client.from("accommodations").select("*").order("name");
    if (error) throw error;
    const list = document.querySelector("#admin-stays-list");
    list.replaceChildren();
    (data ?? []).forEach((stay) => {
      const row = document.createElement("tr");
      cell(row, stay.name);
      cell(row, stay.region);
      cell(row, stay.price_from_usd == null ? "Ask for rate" : formatUsd(stay.price_from_usd));
      cell(row, stay.is_sample ? "Sample" : "Business listing");
      const actions = document.createElement("td");
      actions.append(actionButton("Edit", "edit-stay", stay.id));
      row.append(actions);
      list.append(row);
    });
    if (!data?.length) list.append(emptyRow(5, "No accommodation listings have been added."));
  };

  const loadMedia = async () => {
    const { data, error } = await client.from("gallery_items").select("*").order("sort_order").order("created_at", { ascending: false });
    if (error) throw error;
    const list = document.querySelector("#admin-media-list");
    list.replaceChildren();
    (data ?? []).forEach((item) => {
      const row = document.createElement("article");
      row.className = "admin-media-item";
      const title = document.createElement("div");
      title.append(makeStatusBadge(item.media_type), document.createElement("strong"));
      title.querySelector("strong").textContent = item.title;
      row.append(title, makeElement("p", "", `${item.caption || "No caption"} · ${item.is_active ? "Published" : "Hidden"}`));
      row.append(actionButton("Delete", "delete-media", item.id, "admin-action admin-action-danger"));
      list.append(row);
    });
    if (!data?.length) list.append(makeElement("p", "admin-empty-cell", "No media has been uploaded."));
  };

  const loadContent = async () => {
    const { data, error } = await client.from("site_content").select("*").order("content_key");
    if (error) throw error;
    const list = document.querySelector("#admin-content-list");
    list.replaceChildren();
    (data ?? []).forEach((item) => {
      const row = document.createElement("tr");
      cell(row, item.content_key);
      cell(row, item.title);
      cell(row, item.body);
      cell(row, item.is_active ? "Yes" : "No");
      const actions = document.createElement("td");
      actions.append(actionButton("Edit", "edit-content", item.content_key));
      row.append(actions);
      list.append(row);
    });
    if (!data?.length) list.append(emptyRow(5, "No editable content has been added."));
  };

  const makeElement = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const refreshDashboard = async () => {
    setMessage(status, "Refreshing dashboard…");
    try {
      await Promise.all([loadBookings(), loadEnquiries(), loadPackages(), loadDepartures(), loadStays(), loadMedia(), loadContent()]);
      setMessage(status, "Dashboard is up to date.");
    } catch (error) {
      reportFailure("Could not load dashboard data.", error);
    }
  };
  const verifyAdminSession = async () => {
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) {
      reportFailure("Could not check the sign-in session.", sessionError);
      return;
    }
    if (!sessionData.session) {
      showDashboard(false);
      return;
    }
    const { data: isAdmin, error } = await client.rpc("is_admin");
    if (error || isAdmin !== true) {
      await client.auth.signOut();
      showDashboard(false);
      setMessage(loginFeedback, error ? "Admin access could not be verified." : "This account does not have admin access.", true);
      if (error) console.error("Could not verify the admin role.", error);
      return;
    }
    showDashboard(true);
    await refreshDashboard();
  };

  forgotPasswordButton.addEventListener("click", async () => {
    const emailInput = loginForm.elements.email;
    if (!emailInput.reportValidity()) return;

    forgotPasswordButton.disabled = true;
    setMessage(loginFeedback, "Sending a password reset email…");
    try {
      const redirectTo = new URL("admin.html?mode=password-reset", window.location.href).toString();
      const { error } = await client.auth.resetPasswordForEmail(emailInput.value.trim(), { redirectTo });
      if (error) throw error;
      setMessage(loginFeedback, "If an account exists for that address, a password reset email has been sent.");
    } catch (error) {
      console.error("Could not send a password reset email.", error);
      setMessage(loginFeedback, error.message || "Could not send a password reset email.", true);
    } finally {
      forgotPasswordButton.disabled = false;
    }
  });

  document.querySelector("#admin-password-reset-cancel").addEventListener("click", () => {
    showPasswordReset(false);
    setMessage(loginFeedback, "");
  });

  passwordResetForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!passwordResetForm.reportValidity()) return;

    const password = passwordResetForm.elements.password.value;
    if (password !== passwordResetForm.elements.confirm_password.value) {
      setMessage(loginFeedback, "The passwords do not match.", true);
      return;
    }

    const button = passwordResetForm.querySelector('button[type="submit"]');
    button.disabled = true;
    setMessage(loginFeedback, "Updating your password…");
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      passwordResetForm.reset();
      window.history.replaceState(null, "", window.location.pathname);
      showPasswordReset(false);
      setMessage(loginFeedback, "Password updated. Signing you in…");
      await verifyAdminSession();
    } catch (error) {
      console.error("Admin password update failed.", error);
      setMessage(loginFeedback, error.message || "Could not update your password.", true);
    } finally {
      button.disabled = false;
    }
  });

  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") {
      showPasswordReset(true);
      setMessage(loginFeedback, "Choose a new password for your administrator account.");
    }
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!loginForm.reportValidity()) return;
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    setMessage(loginFeedback, "Signing in…");
    try {
      const { error } = await client.auth.signInWithPassword({
        email: loginForm.elements.email.value.trim(),
        password: loginForm.elements.password.value,
      });
      if (error) throw error;
      const { data: isAdmin, error: roleError } = await client.rpc("is_admin");
      if (roleError || isAdmin !== true) {
        await client.auth.signOut();
        throw roleError || new Error("This account does not have admin access.");
      }
      setMessage(loginFeedback, "");
      showDashboard(true);
      await refreshDashboard();
    } catch (error) {
      console.error("Admin sign-in failed.", error);
      setMessage(loginFeedback, error.message || "Sign-in failed.", true);
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector("#admin-signout").addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) {
      reportFailure("Could not sign out.", error);
      return;
    }
    showDashboard(false);
    setMessage(loginFeedback, "You have signed out.");
  });
  document.querySelectorAll("[data-admin-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-admin-tab]").forEach((tab) => tab.classList.toggle("selected", tab === button));
      document.querySelectorAll("[data-admin-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.adminPanel !== button.dataset.adminTab;
      });
    });
  });
  document.querySelectorAll("[data-admin-refresh]").forEach((button) => button.addEventListener("click", refreshDashboard));
  document.querySelectorAll("[data-admin-reset]").forEach((button) => {
    button.addEventListener("click", () => document.getElementById(button.dataset.adminReset).reset());
  });

  document.querySelector("#admin-package-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const record = {
      slug: data.get("slug"),
      name: data.get("name"),
      category: data.get("category"),
      description: data.get("description") || "",
      duration_days: Number(data.get("duration_days")),
      destinations: String(data.get("destinations")).split(",").map((value) => value.trim()).filter(Boolean),
      price_usd: Number(data.get("price_usd")),
      image_url: data.get("image_url") || "",
      is_active: form.elements.is_active.checked,
    };
    const id = data.get("id");
    const result = id
      ? await client.from("packages").update(record).eq("id", id)
      : await client.from("packages").insert(record);
    if (result.error) {
      reportFailure("Could not save this package.", result.error);
      return;
    }
    form.reset();
    form.elements.id.value = "";
    setMessage(status, "Package saved.");
    await refreshDashboard();
  });

  document.querySelector("#admin-departure-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const result = await client.from("departures").insert({
      package_id: data.get("package_id"),
      starts_on: data.get("starts_on"),
      ends_on: data.get("ends_on"),
      capacity: Number(data.get("capacity")),
      is_active: form.elements.is_active.checked,
    });
    if (result.error) {
      reportFailure("Could not add this departure.", result.error);
      return;
    }
    form.reset();
    form.elements.is_active.checked = true;
    setMessage(status, "Departure added. Available dates can now appear in online booking.");
    await refreshDashboard();
  });

  document.querySelector("#admin-stay-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const priceValue = data.get("price_from_usd");
    const record = {
      slug: data.get("slug"),
      name: data.get("name"),
      region: data.get("region"),
      accommodation_type: data.get("accommodation_type"),
      description: data.get("description") || "",
      amenities: String(data.get("amenities") || "").split(",").map((value) => value.trim()).filter(Boolean),
      price_from_usd: priceValue === "" ? null : Number(priceValue),
      image_url: data.get("image_url") || "",
      website_url: data.get("website_url") || "",
      is_sample: form.elements.is_sample.checked,
      is_active: form.elements.is_active.checked,
    };
    const id = data.get("id");
    const result = id
      ? await client.from("accommodations").update(record).eq("id", id)
      : await client.from("accommodations").insert(record);
    if (result.error) {
      reportFailure("Could not save this accommodation.", result.error);
      return;
    }
    form.reset();
    form.elements.id.value = "";
    form.elements.is_sample.checked = true;
    form.elements.is_active.checked = true;
    setMessage(status, "Accommodation listing saved.");
    await refreshDashboard();
  });

  document.querySelector("#admin-media-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const file = form.elements.file.files[0];
    const acceptedTypes = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm", "video/quicktime"];
    if (!file || !acceptedTypes.includes(file.type) || file.size > 50 * 1024 * 1024) {
      setMessage(status, "Choose a supported image or video file no larger than 50 MB.", true);
      return;
    }
    const isVideo = file.type.startsWith("video/");
    if ((form.elements.media_type.value === "video") !== isVideo) {
      setMessage(status, "The selected media type does not match the file.", true);
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    setMessage(status, "Uploading media…");
    const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
    try {
      const { error: uploadError } = await client.storage.from("site-media").upload(path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      const data = new FormData(form);
      const { error: insertError } = await client.from("gallery_items").insert({
        media_type: data.get("media_type"),
        title: data.get("title"),
        caption: data.get("caption") || "",
        storage_path: path,
        is_active: form.elements.is_active.checked,
      });
      if (insertError) {
        const { error: cleanupError } = await client.storage.from("site-media").remove([path]);
        if (cleanupError) console.error("Could not remove the unlisted uploaded file.", cleanupError);
        throw insertError;
      }
      form.reset();
      form.elements.is_active.checked = true;
      setMessage(status, "Media uploaded and saved.");
      await refreshDashboard();
    } catch (error) {
      reportFailure("Could not upload this media.", error);
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector("#admin-content-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const { error } = await client.from("site_content").upsert({
      content_key: data.get("content_key"),
      title: data.get("title") || "",
      body: data.get("body") || "",
      is_active: form.elements.is_active.checked,
    });
    if (error) {
      reportFailure("Could not save this site content.", error);
      return;
    }
    form.reset();
    form.elements.is_active.checked = true;
    setMessage(status, "Site content saved.");
    await refreshDashboard();
  });

  document.querySelector("#admin-dashboard").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-admin-action]");
    if (!button || button.dataset.adminAction.includes("status")) return;
    const { adminAction: action, rowId } = button.dataset;
    try {
      if (action === "edit-package") {
        const { data, error } = await client.from("packages").select("*").eq("id", rowId).single();
        if (error) throw error;
        const form = document.querySelector("#admin-package-form");
        Object.entries(data).forEach(([key, value]) => {
          if (form.elements[key]) {
            if (form.elements[key].type === "checkbox") form.elements[key].checked = Boolean(value);
            else form.elements[key].value = Array.isArray(value) ? value.join(", ") : value ?? "";
          }
        });
        document.querySelector('[data-admin-tab="packages"]').click();
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (action === "edit-stay") {
        const { data, error } = await client.from("accommodations").select("*").eq("id", rowId).single();
        if (error) throw error;
        const form = document.querySelector("#admin-stay-form");
        Object.entries(data).forEach(([key, value]) => {
          if (form.elements[key]) {
            if (form.elements[key].type === "checkbox") form.elements[key].checked = Boolean(value);
            else form.elements[key].value = Array.isArray(value) ? value.join(", ") : value ?? "";
          }
        });
        document.querySelector('[data-admin-tab="stays"]').click();
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (action === "edit-content") {
        const { data, error } = await client.from("site_content").select("*").eq("content_key", rowId).single();
        if (error) throw error;
        const form = document.querySelector("#admin-content-form");
        Object.entries(data).forEach(([key, value]) => {
          if (form.elements[key]) {
            if (form.elements[key].type === "checkbox") form.elements[key].checked = Boolean(value);
            else form.elements[key].value = value ?? "";
          }
        });
        document.querySelector('[data-admin-tab="content"]').click();
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (action === "toggle-departure") {
        const { data, error } = await client.from("departures").select("is_active").eq("id", rowId).single();
        if (error) throw error;
        const { error: updateError } = await client.from("departures").update({ is_active: !data.is_active }).eq("id", rowId);
        if (updateError) throw updateError;
        await refreshDashboard();
      } else if (action === "save-capacity") {
        const input = document.querySelector(`[data-capacity-id="${CSS.escape(rowId)}"]`);
        const capacity = Number(input.value);
        if (!Number.isInteger(capacity) || capacity < 1) throw new Error("Seat capacity must be a positive whole number.");
        const { error } = await client.rpc("admin_set_departure_capacity", {
          p_departure_id: rowId,
          p_capacity: capacity,
        });
        if (error) throw error;
        setMessage(status, "Departure capacity updated.");
        await refreshDashboard();
      } else if (action === "delete-media") {
        if (!window.confirm("Remove this media item from the gallery?")) return;
        const { data, error } = await client.from("gallery_items").select("storage_path").eq("id", rowId).single();
        if (error) throw error;
        const { error: deleteRowError } = await client.from("gallery_items").delete().eq("id", rowId);
        if (deleteRowError) throw deleteRowError;
        if (data.storage_path) {
          const { error: storageError } = await client.storage.from("site-media").remove([data.storage_path]);
          if (storageError) {
            reportFailure("Gallery entry was removed, but its stored file could not be deleted.", storageError);
            await refreshDashboard();
            return;
          }
        }
        setMessage(status, "Media item removed.");
        await refreshDashboard();
      }
    } catch (error) {
      reportFailure("Dashboard action could not be completed.", error);
    }
  });

  document.querySelector("#admin-dashboard").addEventListener("change", async (event) => {
    const control = event.target.closest("[data-admin-action]");
    if (!control) return;
    try {
      if (control.dataset.adminAction === "booking-status") {
        const nextStatus = control.value;
        if (nextStatus === "confirmed") throw new Error("Bookings can only be confirmed by verified payment processing.");
        const { error } = await client.from("bookings").update({ status: nextStatus }).eq("id", control.dataset.rowId);
        if (error) throw error;
        setMessage(status, "Booking status updated. Payment confirmation remains server-verified.");
      } else if (control.dataset.adminAction === "enquiry-status") {
        const { error } = await client.from("enquiries").update({ status: control.value }).eq("id", control.dataset.rowId);
        if (error) throw error;
        setMessage(status, "Enquiry status updated.");
      }
    } catch (error) {
      reportFailure("Could not update this record.", error);
      await refreshDashboard();
    }
  });

  if (passwordResetMode) {
    showPasswordReset(true);
    setMessage(loginFeedback, "Choose a new password for your administrator account.");
  } else {
    verifyAdminSession();
  }
});
