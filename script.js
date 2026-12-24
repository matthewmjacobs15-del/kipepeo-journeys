document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".main-nav");
  document.querySelectorAll(".footer-bottom > span:first-child").forEach((copyright) => {
    copyright.textContent = copyright.textContent.replace(/© \d{4}/, `© ${new Date().getFullYear()}`);
  });

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      navigation.classList.toggle("open", !isOpen);
    });

    navigation.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation");
        navigation.classList.remove("open");
      }
    });
  }

  const searchForm = document.querySelector("#destination-search");
  if (searchForm) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const destination = searchForm.elements.destination.value.trim().toLowerCase();
      const style = searchForm.elements.style.value;
      const destinationTargets = {
        serengeti: "serengeti",
        kilimanjaro: "kilimanjaro",
        ngorongoro: "ngorongoro",
        zanzibar: "zanzibar",
        tarangire: "tarangire",
        "lake manyara": "manyara"
      };
      const targetId = Object.hasOwn(destinationTargets, destination) ? destinationTargets[destination] : null;

      if (targetId) {
        window.location.href = `destinations.html#${targetId}`;
        return;
      }

      const categoryTargets = {
        safari: "serengeti",
        mountain: "kilimanjaro",
        beach: "zanzibar",
        family: "tarangire"
      };
      const target = Object.hasOwn(categoryTargets, style) ? categoryTargets[style] : null;
      window.location.href = target ? `tours.html#${target}` : "destinations.html";
    });
  }

  const filterButtons = document.querySelectorAll(".filter-button");
  const filterStatus = document.querySelector(".filter-status");
  document.querySelectorAll("#tour-list .tour-card").forEach((card) => {
    const itinerary = card.querySelector(".tour-details");
    const link = document.createElement("a");
    link.className = "card-enquire";
    link.href = `tour.html?id=${encodeURIComponent(card.id)}`;
    link.textContent = "View full journey details ↗";
    itinerary?.after(link);
    const bookingLink = document.createElement("a");
    bookingLink.className = "card-enquire";
    bookingLink.href = `booking.html?package=${encodeURIComponent(card.id)}`;
    bookingLink.textContent = "Check departure dates →";
    (card.querySelector(".card-enquire") || link).after(bookingLink);
  });

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      let visibleCount = 0;
      filterButtons.forEach((item) => {
        const selected = item === button;
        item.classList.toggle("selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      document.querySelectorAll("#tour-list .tour-card").forEach((card) => {
        const visible = filter === "all" || card.dataset.category.split(" ").includes(filter);
        card.hidden = !visible;
        if (visible) visibleCount += 1;
      });
      if (filterStatus) {
        filterStatus.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? "journey" : "journeys"}.`;
      }
    });
  });

  const testimonials = Array.from(document.querySelectorAll(".testimonial"));
  if (testimonials.length > 1) {
    let activeIndex = 0;
    const count = document.querySelector(".testimonial-count");
    const showTestimonial = (nextIndex) => {
      activeIndex = (nextIndex + testimonials.length) % testimonials.length;
      testimonials.forEach((testimonial, index) => {
        testimonial.classList.toggle("active", index === activeIndex);
      });
      if (count) {
        count.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(testimonials.length).padStart(2, "0")}`;
      }
    };
    document.querySelector(".testimonial-prev")?.addEventListener("click", () => showTestimonial(activeIndex - 1));
    document.querySelector(".testimonial-next")?.addEventListener("click", () => showTestimonial(activeIndex + 1));
  }

  document.querySelectorAll(".newsletter-form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const feedback = form.querySelector(".form-feedback");
      if (feedback) {
        feedback.textContent = form.dataset.feedback;
      }
      form.reset();
    });
  });

  const enquiryForm = document.querySelector("#enquiry-form");
  if (enquiryForm) {
    const params = new URLSearchParams(window.location.search);
    const tour = params.get("tour");
    const message = enquiryForm.elements.message;
    if (tour && message) {
      message.value = `I'm interested in the ${tour} journey. `;
      message.focus({ preventScroll: true });
    }

    const dateInput = enquiryForm.elements.date;
    if (dateInput) {
      const today = new Date();
      dateInput.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    }

  }

  const gallery = document.querySelector("[data-gallery]");
  if (gallery) {
    const images = Array.from(gallery.querySelectorAll(".gallery-thumb"));
    const image = gallery.querySelector("[data-gallery-image]");
    const caption = gallery.querySelector("[data-gallery-caption]");
    const counter = gallery.querySelector("[data-gallery-counter]");
    let activeIndex = 0;
    const showImage = (index) => {
      activeIndex = (index + images.length) % images.length;
      const selected = images[activeIndex];
      image.src = selected.dataset.gallerySrc;
      image.alt = selected.dataset.galleryAlt;
      caption.textContent = selected.dataset.galleryCaption;
      counter.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(images.length).padStart(2, "0")}`;
      images.forEach((item, itemIndex) => {
        item.classList.toggle("active", itemIndex === activeIndex);
        if (itemIndex === activeIndex) {
          item.setAttribute("aria-current", "true");
        } else {
          item.removeAttribute("aria-current");
        }
      });
    };
    images.forEach((item, index) => item.addEventListener("click", () => showImage(index)));
    gallery.querySelector("[data-gallery-prev]").addEventListener("click", () => showImage(activeIndex - 1));
    gallery.querySelector("[data-gallery-next]").addEventListener("click", () => showImage(activeIndex + 1));
  }

  const tourDetail = document.querySelector("#tour-detail");
  if (tourDetail) {
    const tours = {
      serengeti: {
        title: "Wild heart of Tanzania",
        category: "WILDLIFE SAFARI",
        location: "Serengeti National Park · Ngorongoro Crater",
        duration: "6 days / 5 nights",
        places: "Serengeti · Ngorongoro",
        style: "Private safari",
        price: "$750",
        image: "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=2000&q=88",
        alt: "Lions resting in the grassland",
        description: "Follow the rhythm of the plains across two of Tanzania's most iconic landscapes. Travel with a local guide, take unhurried game drives and make space for the moments that cannot be planned.",
        accommodation: "A thoughtful mix of locally operated safari camps and lodges, selected for their location, hospitality and connection to the landscape. Exact stays depend on the season and your preferences.",
        itinerary: [["Day 1", "Arrive in Arusha, meet your local trip host and settle in."], ["Days 2–4", "Explore the Serengeti on guided game drives, with picnic stops and time to follow wildlife sightings."], ["Day 5", "Descend into Ngorongoro Crater for a full-day wildlife experience."], ["Day 6", "Return to Arusha for your onward journey." ]],
        included: ["Private safari 4×4 with an experienced local guide", "Park and conservation fees shown in your final quote", "Accommodation and meals as listed in the confirmed itinerary", "Drinking water during scheduled game drives"],
        excluded: ["International flights and visa fees", "Travel insurance and personal expenses", "Tips and optional activities", "Items not specified in your final itinerary"]
      },
      kilimanjaro: {
        title: "Above the clouds",
        category: "MOUNTAIN TREK",
        location: "Mount Kilimanjaro · Lemosho Route",
        duration: "8 days / 7 nights",
        places: "Lemosho · Shira · Uhuru Peak",
        style: "Guided mountain trek",
        price: "$800",
        image: "https://images.unsplash.com/photo-1609198092458-38a293c7ac4b?auto=format&fit=crop&w=2000&q=88",
        alt: "Mount Kilimanjaro rising above the landscape",
        description: "Take the scenic Lemosho trail through rainforest, moorland and alpine desert. A steady ascent, experienced mountain crew and careful acclimatisation are at the heart of this summit journey.",
        accommodation: "Mountain camping along the Lemosho route, with pre- and post-climb accommodation in Arusha. Camp arrangements and crew support are confirmed in your trip plan.",
        itinerary: [["Day 1", "Transfer to Londorossi Gate, complete park registration and trek to Mti Mkubwa Camp."], ["Days 2–5", "Cross the Shira Plateau, visit Lava Tower and continue through Barranco Valley."], ["Day 6", "Trek to Barafu Camp and prepare with your guide for summit night."], ["Day 7", "Attempt Uhuru Peak and descend to Mweka Camp."], ["Day 8", "Descend to Mweka Gate and return to Arusha." ]],
        included: ["Mountain crew and licensed local guides", "Park fees and camping arrangements shown in your final quote", "Meals and drinking water while on the mountain", "Group safety equipment and pre-climb briefing"],
        excluded: ["International flights, visa fees and travel insurance", "Personal trekking equipment and porter tips", "Hotel meals not listed in your itinerary", "Items not specified in your final itinerary"]
      },
      zanzibar: {
        title: "Salt air & slow days",
        category: "ISLAND ESCAPE",
        location: "Zanzibar · Stone Town & east coast",
        duration: "5 days / 4 nights",
        places: "Stone Town · Zanzibar coast",
        style: "Island holiday",
        price: "$700",
        image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=2000&q=88",
        alt: "Turquoise water curling over a tropical island beach",
        description: "Let the island set the tempo. Wander Stone Town's storied lanes, visit a spice farm, sail at sunset and leave a few days open for the tide and the moment.",
        accommodation: "A characterful Stone Town stay followed by a locally hosted beach retreat. We can suggest accommodation styles from intimate guesthouses to full-service resorts.",
        itinerary: [["Day 1", "Arrive in Zanzibar and explore Stone Town with a local host."], ["Day 2", "Visit a spice farm and enjoy a sunset dhow sail."], ["Days 3–4", "Unhurried beach time, with an optional reef or village excursion."], ["Day 5", "Breakfast and onward departure." ]],
        included: ["Airport transfers listed in your final itinerary", "Accommodation and breakfast", "Stone Town walk with a local guide", "Activities specifically listed in the agreed plan"],
        excluded: ["Flights to and from Zanzibar", "Travel insurance and personal expenses", "Optional water sports and excursions", "Items not specified in your final itinerary"]
      },
      tarangire: {
        title: "Little explorers, big skies",
        category: "FAMILY SAFARI",
        location: "Tarangire National Park · Lake Manyara",
        duration: "4 days / 3 nights",
        places: "Tarangire · Lake Manyara",
        style: "Family safari",
        price: "$750",
        image: "https://images.unsplash.com/photo-1535338454770-8be927b5a00b?auto=format&fit=crop&w=2000&q=88",
        alt: "Acacia trees against the African sunset",
        description: "A relaxed northern circuit safari with shorter drives, wildlife-rich stops and plenty of room for curiosity. We'll adjust the pace and activities around your family's ages and interests.",
        accommodation: "Family-friendly lodges and camps with comfortable shared spaces and a welcoming atmosphere. Specific room types and availability are confirmed in your quote.",
        itinerary: [["Day 1", "Meet your guide in Arusha and travel to Tarangire."], ["Day 2", "Enjoy morning and afternoon game drives with a picnic lunch."], ["Day 3", "Explore Lake Manyara's forest and lakeshore habitats."], ["Day 4", "Return to Arusha." ]],
        included: ["Private safari vehicle and local guide", "Park fees shown in your final quote", "Accommodation and meals on the agreed itinerary", "Flexible activity planning for your family"],
        excluded: ["Flights, visa fees and travel insurance", "Personal expenses and gratuities", "Optional activities not listed in your itinerary", "Items not specified in your final itinerary"]
      },
      ngorongoro: {
        title: "The northern circuit, unrushed",
        category: "PRIVATE SAFARI",
        location: "Tarangire · Ngorongoro · Serengeti",
        duration: "7 days / 6 nights",
        places: "Three northern circuit parks",
        style: "Private safari",
        price: "$800",
        image: "https://images.unsplash.com/photo-1534177616072-ef7dc120449d?auto=format&fit=crop&w=2000&q=88",
        alt: "A wide view across the Ngorongoro conservation area",
        description: "Explore three distinct parks with a private local guide, taking the time to notice the different landscapes and wildlife along the way.",
        accommodation: "A mix of locally operated lodges and safari camps, chosen for park access and a comfortable pace. The final stays depend on dates and availability.",
        itinerary: [["Days 1–2", "Arrive and explore Tarangire's river country and baobab groves."], ["Day 3", "Descend into Ngorongoro Crater with your guide."], ["Days 4–6", "Travel into the Serengeti for guided game drives."], ["Day 7", "Return to Arusha or connect to your next destination." ]],
        included: ["Private 4×4 safari vehicle and local guide", "Park and conservation fees detailed in the final quote", "Accommodation and meals listed in your itinerary", "Drinking water during scheduled game drives"],
        excluded: ["International flights and visa fees", "Travel insurance and personal expenses", "Tips and optional activities", "Items not specified in your final itinerary"]
      },
      honeymoon: {
        title: "Wild places, just us",
        category: "SAFARI & BEACH",
        location: "Serengeti · Ngorongoro · Zanzibar",
        duration: "10 days / 9 nights",
        places: "Safari parks · Zanzibar",
        style: "Private celebration trip",
        price: "$800",
        image: "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=2000&q=88",
        alt: "A quiet tropical beach for a romantic island escape",
        description: "A celebration of wild places and slow island days. Spend time on safari with a private guide, then trade the savannah for an Indian Ocean horizon.",
        accommodation: "A considered combination of safari camps and an island retreat, with room for special touches. Share the moments you want to celebrate and we'll shape the details with you.",
        itinerary: [["Days 1–2", "Arrive in Arusha and travel to the Serengeti."], ["Days 3–5", "Enjoy private game drives and a stay in the bush."], ["Day 6", "Explore Ngorongoro en route back to Arusha."], ["Days 7–10", "Fly to Zanzibar for a private island retreat and a relaxed departure." ]],
        included: ["Private safari guide and vehicle", "Accommodation and meals listed in the confirmed itinerary", "Park fees and domestic transfers detailed in the final quote", "Celebration touches agreed during trip planning"],
        excluded: ["International flights and visa fees", "Travel insurance and personal expenses", "Optional experiences not listed in the quote", "Items not specified in your final itinerary"]
      }
    };
    const id = new URLSearchParams(window.location.search).get("id");
    const selectedTour = Object.hasOwn(tours, id) ? tours[id] : null;
    if (!selectedTour) {
      document.title = "Journey not found | Kipepeo Journeys";
      tourDetail.querySelector("#detail-title").textContent = "Journey not found";
      tourDetail.querySelector("#detail-location").textContent = "This journey may have moved. Explore our current sample trips.";
      tourDetail.querySelector(".tour-detail-layout").hidden = true;
    } else {
      document.title = `${selectedTour.title} | Kipepeo Journeys`;
      tourDetail.querySelector("#detail-title").textContent = selectedTour.title;
      tourDetail.querySelector("#detail-category").textContent = selectedTour.category;
      tourDetail.querySelector("#detail-location").textContent = selectedTour.location;
      tourDetail.querySelector("#detail-duration").textContent = selectedTour.duration;
      tourDetail.querySelector("#detail-places").textContent = selectedTour.places;
      tourDetail.querySelector("#detail-style").textContent = selectedTour.style;
      tourDetail.querySelector("#detail-price").textContent = selectedTour.price;
      tourDetail.querySelector("#detail-description").textContent = selectedTour.description;
      tourDetail.querySelector("#detail-accommodation").textContent = selectedTour.accommodation;
      const heroImage = tourDetail.querySelector("#detail-image");
      heroImage.src = selectedTour.image;
      heroImage.alt = selectedTour.alt;
      selectedTour.itinerary.forEach(([day, activity]) => {
        const item = document.createElement("li");
        const label = document.createElement("strong");
        label.textContent = `${day}: `;
        item.append(label, document.createTextNode(activity));
        tourDetail.querySelector("#detail-itinerary").append(item);
      });
      [["included", selectedTour.included], ["excluded", selectedTour.excluded]].forEach(([listId, entries]) => {
        const list = tourDetail.querySelector(`#detail-${listId}`);
        entries.forEach((entry) => {
          const item = document.createElement("li");
          item.textContent = entry;
          list.append(item);
        });
      });
      const tourForm = tourDetail.querySelector("#tour-enquiry-form");
      tourForm.dataset.packageName = selectedTour.title;
      const bookingLink = tourDetail.querySelector("#detail-book-link");
      bookingLink.href = `booking.html?package=${encodeURIComponent(id)}`;
      const dateInput = tourForm.elements.date;
      const today = new Date();
      dateInput.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    }
  }
});
