
const EXCHANGE_RATE_API_KEY = "8de35ae43f3537baa815adc8";
const TICKETMASTER_KEY_STORAGE = "wanderlustTicketmasterKey";
const DEFAULT_TICKETMASTER_KEY = "DOrcGgv24OA7W0rnInGzeZpNWzGxWnav";
const PLANS_STORAGE_KEY = "wanderlustPlans";

const API = {
  countries: "https://date.nager.at/api/v3/AvailableCountries",
  holidays: (year, code) => `https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`,
  longWeekends: (year, code) => `https://date.nager.at/api/v3/LongWeekend/${year}/${code}`,
  countryInfo: (code) => `https://restcountries.com/v3.1/alpha/${code}`,
  weather: (lat, lng) =>
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,uv_index&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,sunrise,sunset,uv_index_max,wind_speed_10m_max,wind_direction_10m_dominant&timezone=auto`,
  sunTimes: (lat, lng, date) =>
    `https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lng}&date=${date}&formatted=0`,
  events: (city, country, apiKey) =>
    `https://app.ticketmaster.com/discovery/v2/events.json?apikey=${apiKey}&city=${encodeURIComponent(
      city
    )}&countryCode=${country}&size=20`,
  exchangeRates: (base) =>
    `https://v6.exchangerate-api.com/v6/${EXCHANGE_RATE_API_KEY}/latest/${base}`,
};

const state = {
  countries: [],
  countryCode: "",
  countryName: "",
  city: "",
  year: new Date().getFullYear(),
  coords: null,
  countryInfo: null,
  plans: [],
  rates: null,
  ratesUpdated: null,
};

const viewMeta = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Welcome back! Ready to plan your next adventure?",
  },
  holidays: {
    title: "Holidays",
    subtitle: "Official holidays based on your selected country and year.",
  },
  events: {
    title: "Events",
    subtitle: "Live events happening in your selected city.",
  },
  weather: {
    title: "Weather",
    subtitle: "7-day forecast for your selected destination.",
  },
  "long-weekends": {
    title: "Long Weekends",
    subtitle: "Best long-weekend opportunities for quick trips.",
  },
  currency: {
    title: "Currency Converter",
    subtitle: "Live exchange rates to plan your travel budget.",
  },
  "sun-times": {
    title: "Sun Times",
    subtitle: "Sunrise, sunset, and daylight info for photographers.",
  },
  "my-plans": {
    title: "My Plans",
    subtitle: "All your saved holidays, events, and long weekends.",
  },
};

const viewRoutes = {
  dashboard: "#/",
  holidays: "#/holidays",
  events: "#/events",
  weather: "#/weather",
  "long-weekends": "#/long-weekends",
  currency: "#/currency",
  "sun-times": "#/sun-times",
  "my-plans": "#/plans",
};

const weatherCodes = {
  0: { label: "Clear sky", icon: "sun" },
  1: { label: "Mainly clear", icon: "sun" },
  2: { label: "Partly cloudy", icon: "cloud-sun" },
  3: { label: "Overcast", icon: "cloud" },
  45: { label: "Fog", icon: "smog" },
  48: { label: "Rime fog", icon: "smog" },
  51: { label: "Light drizzle", icon: "cloud-rain" },
  53: { label: "Drizzle", icon: "cloud-rain" },
  55: { label: "Dense drizzle", icon: "cloud-showers-heavy" },
  61: { label: "Slight rain", icon: "cloud-rain" },
  63: { label: "Rain", icon: "cloud-showers-heavy" },
  65: { label: "Heavy rain", icon: "cloud-showers-heavy" },
  71: { label: "Snow", icon: "snowflake" },
  73: { label: "Snow showers", icon: "snowflake" },
  75: { label: "Heavy snow", icon: "snowflake" },
  80: { label: "Rain showers", icon: "cloud-rain" },
  81: { label: "Heavy showers", icon: "cloud-showers-heavy" },
  82: { label: "Violent showers", icon: "cloud-bolt" },
  95: { label: "Thunderstorm", icon: "bolt" },
  96: { label: "Thunderstorm with hail", icon: "bolt" },
  99: { label: "Thunderstorm with hail", icon: "bolt" },
};

const currencyFlags = {
  USD: "us",
  EUR: "eu",
  GBP: "gb",
  EGP: "eg",
  AED: "ae",
  SAR: "sa",
  JPY: "jp",
  CAD: "ca",
  INR: "in",
  AUD: "au",
  CHF: "ch",
  CNY: "cn",
};

const qs = (selector, scope = document) => scope.querySelector(selector);
const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const formatNumber = (value) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const formatDay = (date) =>
  new Date(date).toLocaleDateString("en-US", { weekday: "long" });

const toTime = (dateString) =>
  new Date(dateString).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

const renderEmptyState = (containerId, title, message) => {
  const container = qs(containerId);
  if (!container) return;
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon"><i class="fa-solid fa-globe"></i></div>
      <h3>${title}</h3>
      <p>${message}</p>
    </div>
  `;
};

const showToast = (message, type = "info") => {
  const container = qs("#toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  const icon =
    type === "success"
      ? "fa-circle-check"
      : type === "error"
      ? "fa-circle-xmark"
      : "fa-circle-info";
  toast.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <span>${message}</span>
    <button class="toast-close" type="button" aria-label="Close notification">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));
  const close = toast.querySelector(".toast-close");
  if (close) {
    close.addEventListener("click", () => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 250);
    });
  }
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};

const setLoading = (isLoading, text = "Loading...") => {
  const overlay = qs("#loading-overlay");
  const loadingText = qs("#loading-text");
  if (!overlay || !loadingText) return;
  loadingText.textContent = text;
  overlay.classList.toggle("hidden", !isLoading);
};

const fetchJson = async (url, errorMessage) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(errorMessage || `Request failed: ${response.status}`);
  }
  return response.json();
};

const savePlans = () => {
  localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(state.plans));
  updatePlansBadge();
  renderPlans(getActivePlanFilter());
};

const loadPlans = () => {
  const raw = localStorage.getItem(PLANS_STORAGE_KEY);
  state.plans = raw ? JSON.parse(raw) : [];
  updatePlansBadge();
};

const updatePlansBadge = () => {
  const badge = qs("#plans-count");
  if (!badge) return;
  badge.textContent = state.plans.length;
  badge.classList.toggle("hidden", state.plans.length === 0);
  const statSaved = qs("#stat-saved");
  if (statSaved) statSaved.textContent = state.plans.length;
  updatePlanFilters();
};

const encodePlan = (plan) => encodeURIComponent(JSON.stringify(plan));
const decodePlan = (value) => JSON.parse(decodeURIComponent(value));

const isPlanSaved = (planId) => state.plans.some((plan) => plan.id === planId);

const togglePlan = (plan) => {
  if (isPlanSaved(plan.id)) {
    state.plans = state.plans.filter((item) => item.id !== plan.id);
    showToast("Removed from My Plans", "info");
  } else {
    state.plans.unshift(plan);
    showToast("Saved to My Plans", "success");
  }
  savePlans();
  refreshSaveButtons();
};

const getActivePlanFilter = () => {
  const active = qs(".plan-filter.active");
  return active?.dataset.filter || "all";
};

const refreshSaveButtons = () => {
  qsa(".js-save-plan").forEach((button) => {
    const plan = decodePlan(button.dataset.plan);
    const saved = isPlanSaved(plan.id);
    button.classList.toggle("saved", saved);
    button.innerHTML = saved
      ? '<i class="fa-solid fa-heart"></i>'
      : '<i class="fa-regular fa-heart"></i>';
  });
};

const setRoute = (view, replace = false) => {
  const hash = viewRoutes[view] || "#/";
  const payload = { view };
  if (replace) {
    history.replaceState(payload, "", hash);
  } else {
    history.pushState(payload, "", hash);
  }
};

const resolveViewFromPath = (path) => {
  const normalized = path || "#/";
  const match = Object.entries(viewRoutes).find(([, route]) => route === normalized);
  return match ? match[0] : "dashboard";
};

const bindNavigation = () => {
  qsa(".nav-item").forEach((item) => {
    item.addEventListener("click", (event) => {
      event.preventDefault();
      const view = item.dataset.view;
      showView(view);
    });
  });
};

const showView = (view, shouldRoute = true) => {
  qsa(".view").forEach((section) => section.classList.remove("active"));
  const target = qs(`#${view}-view`);
  if (target) target.classList.add("active");

  qsa(".nav-item").forEach((item) =>
    item.classList.toggle("active", item.dataset.view === view)
  );

  const meta = viewMeta[view];
  if (meta) {
    const title = qs("#page-title");
    const subtitle = qs("#page-subtitle");
    if (title) title.textContent = meta.title;
    if (subtitle) subtitle.textContent = meta.subtitle;
  }

  if (view === "events") {
    ensureTicketmasterKey();
  }

  if (shouldRoute) {
    setRoute(view);
  }

  const viewLabels = {
    dashboard: "Loading dashboard...",
    holidays: "Loading holidays...",
    events: "Loading events...",
    weather: "Loading weather...",
    "long-weekends": "Loading long weekends...",
    currency: "Loading currency...",
    "sun-times": "Loading sun times...",
    "my-plans": "Loading plans...",
  };
  setLoading(true, viewLabels[view] || "Loading...");
  setTimeout(() => setLoading(false), 400);
};

const bindMobileMenu = () => {
  const menuBtn = qs("#mobile-menu-btn");
  const sidebar = qs("#sidebar");
  const overlay = qs("#sidebar-overlay");
  if (!menuBtn || !sidebar || !overlay) return;
  menuBtn.addEventListener("click", () => {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("hidden");
  });
  overlay.addEventListener("click", () => {
    sidebar.classList.remove("open");
    overlay.classList.add("hidden");
  });
};

const updateDateTime = () => {
  const now = new Date();
  const display = qs("#current-datetime");
  if (!display) return;
  display.textContent = now.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const initYears = () => {
  const yearSelect = qs("#global-year");
  if (!yearSelect) return;
  yearSelect.innerHTML = "";
  const base = new Date().getFullYear();
  for (let i = 0; i < 4; i += 1) {
    const year = base + i;
    const option = document.createElement("option");
    option.value = year;
    option.textContent = year;
    if (i === 0) option.selected = true;
    yearSelect.appendChild(option);
  }
  state.year = base;
};

const populateCountries = async () => {
  try {
    const countries = await fetchJson(API.countries, "Failed to load countries");
    state.countries = countries.sort((a, b) => a.name.localeCompare(b.name));
    const select = qs("#global-country");
    if (!select) return;
    select.innerHTML = '<option value="">Select Country</option>';
    state.countries.forEach((country) => {
      const option = document.createElement("option");
      option.value = country.countryCode;
      option.textContent = country.name;
      option.dataset.name = country.name;
      if (country.countryCode === state.countryCode) {
        option.selected = true;
      }
      select.appendChild(option);
    });
    const statCountries = qs("#stat-countries");
    if (statCountries) statCountries.textContent = `${state.countries.length}+`;
    select.value = state.countryCode || "";
    renderCountryDropdownList();
    updateCountryDropdownDisplay();
  } catch (error) {
    showToast("Using default country list", "info");
  }
};

const renderCountryDropdownList = (query = "") => {
  const list = qs("#country-select-list");
  if (!list) return;
  const normalized = query.trim().toLowerCase();
  const countries = normalized
    ? state.countries.filter((country) =>
        country.name.toLowerCase().includes(normalized)
      )
    : state.countries;

  if (!countries.length) {
    list.innerHTML = '<div class="empty-state"><p>No matches found.</p></div>';
    return;
  }

  list.innerHTML = countries
    .map((country) => {
      const code = country.countryCode;
      return `
        <button type="button" class="country-select-option" data-code="${code}" data-name="${country.name}">
          <span class="country-option-left">
            <img class="country-option-flag" src="https://flagcdn.com/w40/${code.toLowerCase()}.png" alt="${country.name}">
            <span class="country-option-name">${country.name}</span>
          </span>
          <span class="country-option-code">${code}</span>
        </button>
      `;
    })
    .join("");
};

const updateCountryDropdownDisplay = () => {
  const placeholder = qs("#country-select-placeholder");
  const value = qs("#country-select-value");
  if (!placeholder || !value) return;
  if (state.countryName) {
    value.textContent = state.countryName;
    value.classList.remove("hidden");
    placeholder.classList.add("hidden");
  } else {
    value.classList.add("hidden");
    placeholder.classList.remove("hidden");
  }
};

const bindCountryDropdown = () => {
  const toggle = qs("#country-select-toggle");
  const panel = qs("#country-select-panel");
  const search = qs("#country-select-search");
  const list = qs("#country-select-list");
  const select = qs("#global-country");
  const wrapper = qs("#country-select");

  if (!toggle || !panel || !search || !list || !select || !wrapper) return;

  toggle.addEventListener("click", () => {
    panel.classList.toggle("hidden");
    if (!panel.classList.contains("hidden")) {
      search.focus();
    }
  });

  search.addEventListener("input", (event) => {
    renderCountryDropdownList(event.target.value);
  });

  list.addEventListener("click", (event) => {
    const option = event.target.closest(".country-select-option");
    if (!option) return;
    const code = option.dataset.code;
    const name = option.dataset.name;
    select.value = code;
    state.countryCode = code;
    state.countryName = name;
    updateCountryDropdownDisplay();
    panel.classList.add("hidden");
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });

  document.addEventListener("click", (event) => {
    if (!wrapper.contains(event.target)) {
      panel.classList.add("hidden");
    }
  });
};
const updateCountryInfo = async (countryCode) => {
  try {
    const data = await fetchJson(API.countryInfo(countryCode), "Failed to load country info");
    state.countryInfo = data[0];
    state.countryName = state.countryInfo.name?.common || countryCode;

    const capital = state.countryInfo.capital?.[0] || state.countryName;
    const capitalList = state.countryInfo.capital?.length
      ? state.countryInfo.capital
      : [capital];
    state.city = capitalList.includes(state.city) ? state.city : capitalList[0];

    const capitalInfo = state.countryInfo.capitalInfo?.latlng;
    const coords = state.countryInfo.latlng;
    state.coords = {
      lat: capitalInfo?.[0] ?? coords?.[0] ?? state.coords.lat,
      lng: capitalInfo?.[1] ?? coords?.[1] ?? state.coords.lng,
    };

    const citySelect = qs("#global-city");
    if (citySelect) {
      citySelect.innerHTML = "";
      capitalList.forEach((city) => {
        const option = document.createElement("option");
        option.value = city;
        option.textContent = city;
        if (city === state.city) option.selected = true;
        citySelect.appendChild(option);
      });
    }

    renderCountryInfo();
  } catch (error) {
    showToast("Country info unavailable", "warning");
  }
};

const renderCountryEmpty = () => {
  const container = qs("#dashboard-country-info");
  if (!container) return;
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon"><i class="fa-solid fa-globe"></i></div>
      <h3>Select a Country</h3>
      <p>Choose a country to see details, holidays, events, and weather.</p>
    </div>
  `;
};

const renderCountryInfo = () => {
  const container = qs("#dashboard-country-info");
  if (!container || !state.countryInfo) return;

  const info = state.countryInfo;
  const flag = info.flags?.svg || `https://flagcdn.com/w160/${state.countryCode.toLowerCase()}.png`;
  const region = [info.region, info.subregion].filter(Boolean).join(" - ");
  const languages = info.languages ? Object.values(info.languages) : [];
  const currencies = info.currencies
    ? Object.entries(info.currencies).map(([code, value]) => `${value.name} (${code})`)
    : [];
  const borders = info.borders || [];
  const callingCode = info.idd?.root && info.idd?.suffixes?.[0]
    ? `${info.idd.root}${info.idd.suffixes[0]}`
    : "N/A";
  const weekStart = info.startOfWeek || "N/A";
  const drivingSide = info.car?.side || "N/A";

  container.innerHTML = `
    <div class="dashboard-country-header">
      <img src="${flag}" alt="${state.countryName}" class="dashboard-country-flag">
      <div class="dashboard-country-title">
        <h3>${state.countryName}</h3>
        <p class="official-name">${info.name?.official || state.countryName}</p>
        <span class="region"><i class="fa-solid fa-location-dot"></i> ${region || "Worldwide"}</span>
      </div>
    </div>
    <div class="dashboard-local-time">
      <div class="local-time-display">
        <i class="fa-solid fa-clock"></i>
        <span class="local-time-value" id="country-local-time">--:--</span>
        <span class="local-time-zone">${info.timezones?.[0] || "UTC"}</span>
      </div>
    </div>
    <div class="dashboard-country-grid">
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-building-columns"></i>
        <span class="label">Capital</span>
        <span class="value">${info.capital?.[0] || "N/A"}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-users"></i>
        <span class="label">Population</span>
        <span class="value">${info.population ? formatNumber(info.population) : "N/A"}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-ruler-combined"></i>
        <span class="label">Area</span>
        <span class="value">${info.area ? `${formatNumber(info.area)} km2` : "N/A"}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-globe"></i>
        <span class="label">Continent</span>
        <span class="value">${info.region || "N/A"}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-phone"></i>
        <span class="label">Calling Code</span>
        <span class="value">${callingCode}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-car"></i>
        <span class="label">Driving Side</span>
        <span class="value">${drivingSide}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-calendar-week"></i>
        <span class="label">Week Starts</span>
        <span class="value">${weekStart}</span>
      </div>
    </div>
    <div class="dashboard-country-extras">
      <div class="dashboard-country-extra">
        <h4><i class="fa-solid fa-coins"></i> Currency</h4>
        <div class="extra-tags">
          ${currencies.length ? currencies.map((item) => `<span class="extra-tag">${item}</span>`).join("") : '<span class="extra-tag">N/A</span>'}
        </div>
      </div>
      <div class="dashboard-country-extra">
        <h4><i class="fa-solid fa-language"></i> Languages</h4>
        <div class="extra-tags">
          ${languages.length ? languages.map((item) => `<span class="extra-tag">${item}</span>`).join("") : '<span class="extra-tag">N/A</span>'}
        </div>
      </div>
      <div class="dashboard-country-extra">
        <h4><i class="fa-solid fa-map-location-dot"></i> Neighbors</h4>
        <div class="extra-tags">
          ${borders.length ? borders.map((item) => `<span class="extra-tag border-tag">${item}</span>`).join("") : '<span class="extra-tag border-tag">None</span>'}
        </div>
      </div>
    </div>
    <div class="dashboard-country-actions">
      <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        state.countryName
      )}" target="_blank" class="btn-map-link">
        <i class="fa-solid fa-map"></i> View on Google Maps
      </a>
    </div>
  `;
  updateLocalTime();
};

const updateLocalTime = () => {
  const clock = qs("#country-local-time");
  if (!clock || !state.countryInfo) return;
  const timezone = state.countryInfo.timezones?.[0] || "UTC";
  if (timezone.startsWith("UTC")) {
    const offset = timezone.replace("UTC", "");
    const sign = offset.startsWith("-") ? -1 : 1;
    const [hours, minutes] = offset.replace("+", "").replace("-", "").split(":");
    const offsetMs = ((Number(hours) || 0) * 60 + (Number(minutes) || 0)) * 60000;
    const utc = new Date();
    const local = new Date(utc.getTime() + sign * offsetMs);
    clock.textContent = local.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } else {
    clock.textContent = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }
};

const updateSelections = () => {
  const countryFlag = qs("#selected-country-flag");
  const countryName = qs("#selected-country-name");
  const cityName = qs("#selected-city-name");
  const destination = qs("#selected-destination");
  updateCountryDropdownDisplay();
  if (!state.countryCode) {
    if (destination) destination.classList.add("hidden");
    if (countryName) countryName.textContent = "";
    if (cityName) cityName.textContent = "";
    renderCountryEmpty();
    return;
  }

  if (destination) destination.classList.remove("hidden");
  if (countryFlag) {
    countryFlag.src = `https://flagcdn.com/w80/${state.countryCode.toLowerCase()}.png`;
    countryFlag.alt = state.countryName;
  }
  if (countryName) countryName.textContent = state.countryName;
  if (cityName) cityName.textContent = `- ${state.city}`;

  qsa(".current-selection-badge").forEach((badge) => {
    const flag = badge.querySelector(".selection-flag");
    if (flag) {
      flag.src = `https://flagcdn.com/w40/${state.countryCode.toLowerCase()}.png`;
      flag.alt = state.countryName;
    }
    const textSpans = badge.querySelectorAll("span");
    if (textSpans[0]) textSpans[0].textContent = state.countryName;
    const citySpan = badge.querySelector(".selection-city");
    if (citySpan) citySpan.textContent = `- ${state.city}`;
    const yearSpan = badge.querySelector(".selection-year");
    if (yearSpan) yearSpan.textContent = state.year;
  });

  const holidaySubtitle = qs("#holidays-view .view-header-content p");
  if (holidaySubtitle) holidaySubtitle.textContent = `Browse public holidays for ${state.countryName} in ${state.year}`;
  const eventsSubtitle = qs("#events-view .view-header-content p");
  if (eventsSubtitle) eventsSubtitle.textContent = `Discover concerts, sports, theatre and more in ${state.city}`;
  const weatherSubtitle = qs("#weather-view .view-header-content p");
  if (weatherSubtitle) weatherSubtitle.textContent = `Check 7-day weather forecasts for ${state.city}`;
};

const renderHolidays = (holidays) => {
  const container = qs("#holidays-content");
  if (!container) return;
  if (!holidays.length) {
    container.innerHTML = '<div class="empty-state"><h3>No holidays found</h3><p>Try a different year.</p></div>';
    return;
  }

  container.innerHTML = holidays
    .map((holiday) => {
      const [year, month, day] = holiday.date.split("-");
      const plan = {
        id: `holiday-${state.countryCode}-${holiday.date}-${holiday.name}`,
        type: "holiday",
        title: holiday.name,
        subtitle: holiday.localName || holiday.name,
        date: holiday.date,
        city: state.city,
        country: state.countryName,
        countryCode: state.countryCode,
      };
      const saved = isPlanSaved(plan.id);
      return `
        <div class="holiday-card">
          <div class="holiday-card-header">
            <div class="holiday-date-box"><span class="day">${day}</span><span class="month">${new Date(holiday.date).toLocaleString(
              "en-US",
              { month: "short" }
            )}</span></div>
            <button class="holiday-action-btn js-save-plan" data-plan="${encodePlan(plan)}">
              ${saved ? '<i class="fa-solid fa-heart"></i>' : '<i class="fa-regular fa-heart"></i>'}
            </button>
          </div>
          <h3>${holiday.name}</h3>
          <p class="holiday-name">${holiday.localName || holiday.name}</p>
          <div class="holiday-card-footer">
            <span class="holiday-day-badge"><i class="fa-regular fa-calendar"></i> ${formatDay(
              holiday.date
            )}</span>
            <span class="holiday-type-badge">${holiday.types?.[0] || "Public"}</span>
          </div>
        </div>
      `;
    })
    .join("");
};

const renderLongWeekends = (longWeekends) => {
  const container = qs("#lw-content");
  if (!container) return;
  if (!longWeekends.length) {
    container.innerHTML = '<div class="empty-state"><h3>No long weekends found</h3><p>Try another year.</p></div>';
    return;
  }

  container.innerHTML = longWeekends
    .map((item, index) => {
      const plan = {
        id: `longweekend-${state.countryCode}-${item.startDate}-${item.endDate}`,
        type: "longweekend",
        title: `Long Weekend #${index + 1}`,
        subtitle: `${formatDate(item.startDate)} - ${formatDate(item.endDate)}`,
        date: item.startDate,
        city: state.city,
        country: state.countryName,
        countryCode: state.countryCode,
      };
      const saved = isPlanSaved(plan.id);
      return `
        <div class="lw-card">
          <div class="lw-card-header">
            <span class="lw-badge"><i class="fa-solid fa-calendar-days"></i> ${item.dayCount} Days</span>
            <button class="holiday-action-btn js-save-plan" data-plan="${encodePlan(plan)}">
              ${saved ? '<i class="fa-solid fa-heart"></i>' : '<i class="fa-regular fa-heart"></i>'}
            </button>
          </div>
          <h3>Long Weekend #${index + 1}</h3>
          <div class="lw-dates"><i class="fa-regular fa-calendar"></i> ${formatDate(
            item.startDate
          )} - ${formatDate(item.endDate)}</div>
          <div class="lw-info-box ${item.needBridgeDay ? "warning" : "success"}">
            <i class="fa-solid ${item.needBridgeDay ? "fa-info-circle" : "fa-check-circle"}"></i>
            ${item.needBridgeDay ? "Bridge day recommended" : "No extra days off needed"}
          </div>
        </div>
      `;
    })
    .join("");
};
const renderEvents = (events) => {
  const container = qs("#events-content");
  if (!container) return;
  if (!events.length) {
    container.innerHTML = '<div class="empty-state"><h3>No events found</h3><p>Try another city or date.</p></div>';
    return;
  }
  container.innerHTML = events
    .map((event) => {
      const image = event.images?.[0]?.url || "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=200&fit=crop";
      const category = event.classifications?.[0]?.segment?.name || "Event";
      const venue = event._embedded?.venues?.[0]?.name || state.city;
      const eventDate = event.dates?.start?.dateTime || event.dates?.start?.localDate;
      const formattedDate = eventDate
        ? new Date(eventDate).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "Date TBA";
      const plan = {
        id: `event-${event.id}`,
        type: "event",
        title: event.name,
        subtitle: formattedDate,
        date: eventDate || event.dates?.start?.localDate,
        city: state.city,
        country: state.countryName,
        countryCode: state.countryCode,
        url: event.url,
      };
      const saved = isPlanSaved(plan.id);
      return `
        <div class="event-card">
          <div class="event-card-image">
            <img src="${image}" alt="${event.name}">
            <span class="event-card-category">${category}</span>
            <button class="event-card-save js-save-plan" data-plan="${encodePlan(plan)}">
              ${saved ? '<i class="fa-solid fa-heart"></i>' : '<i class="fa-regular fa-heart"></i>'}
            </button>
          </div>
          <div class="event-card-body">
            <h3>${event.name}</h3>
            <div class="event-card-info">
              <div><i class="fa-regular fa-calendar"></i>${formattedDate}</div>
              <div><i class="fa-solid fa-location-dot"></i>${venue}, ${state.city}</div>
            </div>
            <div class="event-card-footer">
              <button class="btn-event js-save-plan" data-plan="${encodePlan(plan)}">
                ${saved ? '<i class="fa-solid fa-heart"></i> Saved' : '<i class="fa-regular fa-heart"></i> Save'}
              </button>
              <a href="${event.url || "#"}" class="btn-buy-ticket" target="_blank" rel="noopener">
                <i class="fa-solid fa-ticket"></i> Buy Tickets
              </a>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
};

const renderWeather = (data) => {
  const container = qs("#weather-content");
  if (!container || !data) return;
  const current = data.current;
  const daily = data.daily;
  const hourly = data.hourly;
  const code = current?.weather_code ?? 0;
  const description = weatherCodes[code]?.label || "Clear";
  const icon = weatherCodes[code]?.icon || "sun";

  const hourlyItems = hourly?.time?.slice(0, 8).map((time, index) => {
    const hourlyCode = hourly.weather_code?.[index] ?? code;
    const hourlyIcon = weatherCodes[hourlyCode]?.icon || "sun";
    const timeLabel = index === 0 ? "Now" : new Date(time).toLocaleTimeString("en-US", { hour: "numeric" });
    return `
      <div class="hourly-item ${index === 0 ? "now" : ""}">
        <span class="hourly-time">${timeLabel}</span>
        <div class="hourly-icon"><i class="fa-solid fa-${hourlyIcon}"></i></div>
        <span class="hourly-temp">${Math.round(hourly.temperature_2m[index])}°</span>
      </div>
    `;
  }) || [];

  const dailyItems = daily?.time?.slice(0, 7).map((day, index) => {
    const dayCode = daily.weather_code?.[index] ?? code;
    const dayIcon = weatherCodes[dayCode]?.icon || "sun";
    const dayLabel = index === 0 ? "Today" : new Date(day).toLocaleDateString("en-US", { weekday: "short" });
    const precip = daily.precipitation_probability_max?.[index] ?? 0;
    return `
      <div class="forecast-day ${index === 0 ? "today" : ""}">
        <div class="forecast-day-name"><span class="day-label">${dayLabel}</span><span class="day-date">${new Date(day).toLocaleDateString(
          "en-US",
          { month: "short", day: "numeric" }
        )}</span></div>
        <div class="forecast-icon"><i class="fa-solid fa-${dayIcon}"></i></div>
        <div class="forecast-temps"><span class="temp-max">${Math.round(
          daily.temperature_2m_max[index]
        )}°</span><span class="temp-min">${Math.round(daily.temperature_2m_min[index])}°</span></div>
        <div class="forecast-precip">${precip ? `<i class="fa-solid fa-droplet"></i><span>${precip}%</span>` : ""}</div>
      </div>
    `;
  }) || [];

  container.innerHTML = `
    <div class="weather-hero-card weather-sunny">
      <div class="weather-location">
        <i class="fa-solid fa-location-dot"></i>
        <span>${state.city}</span>
        <span class="weather-time">${new Date(data.current.time).toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })}</span>
      </div>
      <div class="weather-hero-main">
        <div class="weather-hero-left">
          <div class="weather-hero-icon"><i class="fa-solid fa-${icon}"></i></div>
          <div class="weather-hero-temp">
            <span class="temp-value">${Math.round(current.temperature_2m)}</span>
            <span class="temp-unit">°C</span>
          </div>
        </div>
        <div class="weather-hero-right">
          <div class="weather-condition">${description}</div>
          <div class="weather-feels">Feels like ${Math.round(current.apparent_temperature)}°C</div>
          <div class="weather-high-low">
            <span class="high"><i class="fa-solid fa-arrow-up"></i> ${Math.round(
              daily.temperature_2m_max[0]
            )}°</span>
            <span class="low"><i class="fa-solid fa-arrow-down"></i> ${Math.round(
              daily.temperature_2m_min[0]
            )}°</span>
          </div>
        </div>
      </div>
    </div>
    <div class="weather-details-grid">
      <div class="weather-detail-card">
        <div class="detail-icon humidity"><i class="fa-solid fa-droplet"></i></div>
        <div class="detail-info">
          <span class="detail-label">Humidity</span>
          <span class="detail-value">${current.relative_humidity_2m}%</span>
        </div>
      </div>
      <div class="weather-detail-card">
        <div class="detail-icon wind"><i class="fa-solid fa-wind"></i></div>
        <div class="detail-info">
          <span class="detail-label">Wind</span>
          <span class="detail-value">${Math.round(current.wind_speed_10m)} km/h</span>
        </div>
      </div>
      <div class="weather-detail-card">
        <div class="detail-icon uv"><i class="fa-solid fa-sun"></i></div>
        <div class="detail-info">
          <span class="detail-label">UV Index</span>
          <span class="detail-value">${Math.round(current.uv_index || daily.uv_index_max?.[0] || 0)}</span>
        </div>
      </div>
      <div class="weather-detail-card">
        <div class="detail-icon precip"><i class="fa-solid fa-cloud-rain"></i></div>
        <div class="detail-info">
          <span class="detail-label">Precipitation</span>
          <span class="detail-value">${daily.precipitation_probability_max?.[0] || 0}%</span>
        </div>
      </div>
    </div>
    <div class="weather-section">
      <h3 class="weather-section-title"><i class="fa-solid fa-clock"></i> Hourly Forecast</h3>
      <div class="hourly-scroll">
        ${hourlyItems.join("")}
      </div>
    </div>
    <div class="weather-section">
      <h3 class="weather-section-title"><i class="fa-solid fa-calendar-week"></i> 7-Day Forecast</h3>
      <div class="forecast-list">
        ${dailyItems.join("")}
      </div>
    </div>
  `;
};

const renderSunTimes = (data) => {
  const container = qs("#sun-times-content");
  if (!container || !data?.results) return;
  const results = data.results;
  const dayLengthSeconds = Number(results.day_length || 0);
  const dayLengthHours = Math.floor(dayLengthSeconds / 3600);
  const dayLengthMinutes = Math.floor((dayLengthSeconds % 3600) / 60);
  const percent = ((dayLengthSeconds / 86400) * 100).toFixed(1);

  container.innerHTML = `
    <div class="sun-main-card">
      <div class="sun-main-header">
        <div class="sun-location">
          <h2><i class="fa-solid fa-location-dot"></i> ${state.city}</h2>
          <p>Sun times for your selected location</p>
        </div>
        <div class="sun-date-display">
          <div class="date">${formatDate(new Date())}</div>
          <div class="day">${new Date().toLocaleDateString("en-US", { weekday: "long" })}</div>
        </div>
      </div>
      <div class="sun-times-grid">
        <div class="sun-time-card dawn">
          <div class="icon"><i class="fa-solid fa-moon"></i></div>
          <div class="label">Dawn</div>
          <div class="time">${toTime(results.civil_twilight_begin)}</div>
          <div class="sub-label">Civil Twilight</div>
        </div>
        <div class="sun-time-card sunrise">
          <div class="icon"><i class="fa-solid fa-sun"></i></div>
          <div class="label">Sunrise</div>
          <div class="time">${toTime(results.sunrise)}</div>
          <div class="sub-label">Golden Hour Start</div>
        </div>
        <div class="sun-time-card noon">
          <div class="icon"><i class="fa-solid fa-sun"></i></div>
          <div class="label">Solar Noon</div>
          <div class="time">${toTime(results.solar_noon)}</div>
          <div class="sub-label">Sun at Highest</div>
        </div>
        <div class="sun-time-card sunset">
          <div class="icon"><i class="fa-solid fa-sun"></i></div>
          <div class="label">Sunset</div>
          <div class="time">${toTime(results.sunset)}</div>
          <div class="sub-label">Golden Hour End</div>
        </div>
        <div class="sun-time-card dusk">
          <div class="icon"><i class="fa-solid fa-moon"></i></div>
          <div class="label">Dusk</div>
          <div class="time">${toTime(results.civil_twilight_end)}</div>
          <div class="sub-label">Civil Twilight</div>
        </div>
        <div class="sun-time-card daylight">
          <div class="icon"><i class="fa-solid fa-hourglass-half"></i></div>
          <div class="label">Day Length</div>
          <div class="time">${dayLengthHours}h ${dayLengthMinutes}m</div>
          <div class="sub-label">Total Daylight</div>
        </div>
      </div>
    </div>
    <div class="day-length-card">
      <h3><i class="fa-solid fa-chart-pie"></i> Daylight Distribution</h3>
      <div class="day-progress">
        <div class="day-progress-bar">
          <div class="day-progress-fill" style="width: ${percent}%"></div>
        </div>
      </div>
      <div class="day-length-stats">
        <div class="day-stat">
          <div class="value">${dayLengthHours}h ${dayLengthMinutes}m</div>
          <div class="label">Daylight</div>
        </div>
        <div class="day-stat">
          <div class="value">${percent}%</div>
          <div class="label">of 24 Hours</div>
        </div>
        <div class="day-stat">
          <div class="value">${Math.floor((86400 - dayLengthSeconds) / 3600)}h ${Math.floor(
            ((86400 - dayLengthSeconds) % 3600) / 60
          )}m</div>
          <div class="label">Darkness</div>
        </div>
      </div>
    </div>
  `;
};

const renderPlans = (filter = "all") => {
  const container = qs("#plans-content");
  if (!container) return;
  const filtered = filter === "all" ? state.plans : state.plans.filter((plan) => plan.type === filter);

  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
        <h3>No Saved Plans Yet</h3>
        <p>Start exploring and save holidays, events, or long weekends you like!</p>
        <button class="btn-primary" id="start-exploring-btn">
          <i class="fa-solid fa-compass"></i> Start Exploring
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((plan) => {
      return `
        <div class="plan-card">
          <div class="plan-card-type ${plan.type}">${plan.type}</div>
          <div class="plan-card-content">
            <h4>${plan.title}</h4>
            <div class="plan-card-details">
              <div><i class="fa-regular fa-calendar"></i> ${plan.date ? formatDate(plan.date) : "Date TBA"}</div>
              <div><i class="fa-solid fa-location-dot"></i> ${plan.city}, ${plan.country}</div>
            </div>
          </div>
          <div class="plan-card-actions">
            ${plan.url ? `<a class="btn-buy-ticket" href="${plan.url}" target="_blank" rel="noopener"><i class="fa-solid fa-ticket"></i> Tickets</a>` : ""}
            <button class="btn-plan-remove js-remove-plan" data-plan-id="${plan.id}">
              <i class="fa-solid fa-trash"></i> Remove
            </button>
          </div>
        </div>
      `;
    })
    .join("");
  updatePlanFilters();
};

const updatePlanFilters = () => {
  const counts = {
    all: state.plans.length,
    holiday: state.plans.filter((plan) => plan.type === "holiday").length,
    event: state.plans.filter((plan) => plan.type === "event").length,
    longweekend: state.plans.filter((plan) => plan.type === "longweekend").length,
  };

  const filterAll = qs("#filter-all-count");
  if (filterAll) filterAll.textContent = counts.all;
  const filterHoliday = qs("#filter-holiday-count");
  if (filterHoliday) filterHoliday.textContent = counts.holiday;
  const filterEvent = qs("#filter-event-count");
  if (filterEvent) filterEvent.textContent = counts.event;
  const filterLw = qs("#filter-lw-count");
  if (filterLw) filterLw.textContent = counts.longweekend;
};

const ensureTicketmasterKey = () => {
  const key = localStorage.getItem(TICKETMASTER_KEY_STORAGE);
  if (key) return key;
  return DEFAULT_TICKETMASTER_KEY;
};

const requestTicketmasterKey = async () => {
  if (!window.Swal) return "";
  const result = await Swal.fire({
    title: "Ticketmaster API Key",
    text: "Enter your Ticketmaster API key to load events.",
    input: "text",
    inputPlaceholder: "Paste API key",
    showCancelButton: true,
    confirmButtonText: "Save Key",
  });
  if (result.isConfirmed && result.value) {
    localStorage.setItem(TICKETMASTER_KEY_STORAGE, result.value);
    showToast("Ticketmaster key saved", "success");
    return result.value;
  }
  return "";
};
const loadHolidays = async () => {
  if (!state.countryCode) {
    renderEmptyState(
      "#holidays-content",
      "Select a Country",
      "Pick a country to load official holidays."
    );
    const statHolidays = qs("#stat-holidays");
    if (statHolidays) statHolidays.textContent = "0";
    return;
  }
  setLoading(true, "Loading holidays...");
  try {
    const holidays = await fetchJson(API.holidays(state.year, state.countryCode), "Failed to load holidays");
    renderHolidays(holidays);
    const statHolidays = qs("#stat-holidays");
    if (statHolidays) statHolidays.textContent = holidays.length;
  } catch (error) {
    renderHolidays([]);
    showToast("Holidays unavailable", "warning");
  } finally {
    setLoading(false);
    refreshSaveButtons();
  }
};

const loadLongWeekends = async () => {
  if (!state.countryCode) {
    renderEmptyState(
      "#lw-content",
      "Select a Country",
      "Pick a country to see long weekend opportunities."
    );
    return;
  }
  setLoading(true, "Loading long weekends...");
  try {
    const longWeekends = await fetchJson(
      API.longWeekends(state.year, state.countryCode),
      "Failed to load long weekends"
    );
    renderLongWeekends(longWeekends);
  } catch (error) {
    renderLongWeekends([]);
    showToast("Long weekends unavailable", "warning");
  } finally {
    setLoading(false);
    refreshSaveButtons();
  }
};

const loadEvents = async () => {
  const container = qs("#events-content");
  if (!container) return;
  if (!state.countryCode || !state.city) {
    renderEmptyState(
      "#events-content",
      "Select a Destination",
      "Choose a country and city to load events."
    );
    const statEvents = qs("#stat-events");
    if (statEvents) statEvents.textContent = "0";
    return;
  }
  let apiKey = ensureTicketmasterKey();
  if (!apiKey) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-key"></i></div>
        <h3>Ticketmaster API Key Needed</h3>
        <p>Add your Ticketmaster key to load live events.</p>
        <button class="btn-primary js-set-ticketmaster-key"><i class="fa-solid fa-key"></i> Add API Key</button>
      </div>
    `;
    return;
  }
  setLoading(true, "Loading events...");
  try {
    const data = await fetchJson(
      API.events(state.city, state.countryCode, apiKey),
      "Failed to load events"
    );
    const events = data._embedded?.events || [];
    renderEvents(events);
    const statEvents = qs("#stat-events");
    if (statEvents) statEvents.textContent = events.length ? `${events.length}+` : "0";
  } catch (error) {
    renderEvents([]);
    showToast("Events unavailable", "warning");
  } finally {
    setLoading(false);
    refreshSaveButtons();
  }
};

const loadWeather = async () => {
  if (!state.coords?.lat || !state.coords?.lng) {
    renderEmptyState(
      "#weather-content",
      "Select a Destination",
      "Choose a country and city to load weather forecasts."
    );
    return;
  }
  setLoading(true, "Loading weather...");
  try {
    const data = await fetchJson(API.weather(state.coords.lat, state.coords.lng), "Failed to load weather");
    renderWeather(data);
  } catch (error) {
    showToast("Weather unavailable", "warning");
  } finally {
    setLoading(false);
  }
};

const loadSunTimes = async () => {
  if (!state.coords?.lat || !state.coords?.lng) {
    renderEmptyState(
      "#sun-times-content",
      "Select a Destination",
      "Choose a country and city to load sun times."
    );
    return;
  }
  setLoading(true, "Loading sun times...");
  try {
    const date = new Date().toISOString().split("T")[0];
    const data = await fetchJson(API.sunTimes(state.coords.lat, state.coords.lng, date), "Failed to load sun times");
    renderSunTimes(data);
  } catch (error) {
    showToast("Sun times unavailable", "warning");
  } finally {
    setLoading(false);
  }
};

const loadExchangeRates = async (base) => {
  try {
    const data = await fetchJson(API.exchangeRates(base), "Failed to load exchange rates");
    state.rates = data.conversion_rates;
    state.ratesUpdated = data.time_last_update_utc;
    renderCurrency();
  } catch (error) {
    showToast("Exchange rates unavailable", "warning");
  }
};

const renderCurrency = () => {
  if (!state.rates) return;
  const fromSelect = qs("#currency-from");
  const toSelect = qs("#currency-to");
  const amountInput = qs("#currency-amount");
  if (!fromSelect || !toSelect || !amountInput) return;

  const currencies = Object.keys(state.rates).sort();
  const currentFrom = fromSelect.value || "USD";
  const currentTo = toSelect.value || "EGP";

  fromSelect.innerHTML = currencies
    .map((code) => `<option value="${code}" ${code === currentFrom ? "selected" : ""}>${code}</option>`)
    .join("");
  toSelect.innerHTML = currencies
    .map((code) => `<option value="${code}" ${code === currentTo ? "selected" : ""}>${code}</option>`)
    .join("");

  const base = fromSelect.value;
  const target = toSelect.value;
  const amount = Number(amountInput.value || 0);
  const rate = state.rates[target];
  const result = amount * rate;

  const resultContainer = qs("#currency-result");
  if (resultContainer) {
    resultContainer.innerHTML = `
      <div class="conversion-display">
        <div class="conversion-from">
          <span class="amount">${amount.toFixed(2)}</span>
          <span class="currency-code">${base}</span>
        </div>
        <div class="conversion-equals"><i class="fa-solid fa-equals"></i></div>
        <div class="conversion-to">
          <span class="amount">${result.toFixed(2)}</span>
          <span class="currency-code">${target}</span>
        </div>
      </div>
      <div class="exchange-rate-info">
        <p>1 ${base} = ${rate.toFixed(4)} ${target}</p>
        <small>Last updated: ${state.ratesUpdated || "Recently"}</small>
      </div>
    `;
  }

  renderQuickConvert(base);
};

const renderQuickConvert = (base) => {
  const container = qs("#popular-currencies");
  if (!container || !state.rates) return;
  const popular = ["EUR", "GBP", "EGP", "AED", "SAR", "JPY", "CAD", "INR"];
  container.innerHTML = popular
    .filter((code) => state.rates[code])
    .map((code) => {
      const flag = currencyFlags[code] || "un";
      return `
        <div class="popular-currency-card">
          <img src="https://flagcdn.com/w40/${flag}.png" alt="${code}" class="flag">
          <div class="info"><div class="code">${code}</div><div class="name">${code}</div></div>
          <div class="rate">${state.rates[code].toFixed(4)}</div>
        </div>
      `;
    })
    .join("");
};

const bindFormActions = () => {
  const countrySelect = qs("#global-country");
  const citySelect = qs("#global-city");
  const yearSelect = qs("#global-year");
  const exploreBtn = qs("#global-search-btn");
  const clearBtn = qs("#clear-selection-btn");

  if (countrySelect) {
    countrySelect.addEventListener("change", async (event) => {
      state.countryCode = event.target.value || state.countryCode;
      await updateCountryInfo(state.countryCode);
      updateSelections();
    });
  }

  if (citySelect) {
    citySelect.addEventListener("change", (event) => {
      state.city = event.target.value;
      updateSelections();
    });
  }

  if (yearSelect) {
    yearSelect.addEventListener("change", (event) => {
      state.year = Number(event.target.value);
      updateSelections();
    });
  }

  if (exploreBtn) {
    exploreBtn.addEventListener("click", async () => {
      state.countryCode = countrySelect?.value || state.countryCode;
      state.city = citySelect?.value || state.city;
      state.year = Number(yearSelect?.value || state.year);
      const selectionLabel = state.countryName || "your destination";
      showToast(`Exploring ${selectionLabel}!`, "success");
      await updateCountryInfo(state.countryCode);
      updateSelections();
      setLoading(true, `Loading ${state.city}...`);
      await Promise.all([loadHolidays(), loadLongWeekends(), loadEvents(), loadWeather(), loadSunTimes()]);
      setLoading(false);
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (countrySelect) countrySelect.selectedIndex = 1;
      if (citySelect) citySelect.selectedIndex = 0;
      if (yearSelect) yearSelect.selectedIndex = 0;
      state.countryCode = countrySelect?.value || state.countryCode;
      state.city = citySelect?.value || state.city;
      state.year = Number(yearSelect?.value || state.year);
      updateSelections();
    });
  }
};

const bindPlansActions = () => {
  const plansFilters = qsa(".plan-filter");
  plansFilters.forEach((button) => {
    button.addEventListener("click", () => {
      plansFilters.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      renderPlans(button.dataset.filter);
    });
  });

  const clearBtn = qs("#clear-all-plans-btn");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (!window.Swal) {
        state.plans = [];
        savePlans();
        return;
      }
      Swal.fire({
        title: "Clear all saved plans?",
        text: "This will remove everything from My Plans.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Clear All",
      }).then((result) => {
        if (result.isConfirmed) {
          state.plans = [];
          savePlans();
        }
      });
    });
  }
};

const bindCurrencyActions = () => {
  const convertBtn = qs("#convert-btn");
  const swapBtn = qs("#swap-currencies-btn");
  const amountInput = qs("#currency-amount");
  const fromSelect = qs("#currency-from");
  const toSelect = qs("#currency-to");

  if (convertBtn) {
    convertBtn.addEventListener("click", () => {
      if (!state.rates) return;
      renderCurrency();
    });
  }

  if (swapBtn) {
    swapBtn.addEventListener("click", () => {
      if (!fromSelect || !toSelect) return;
      const temp = fromSelect.value;
      fromSelect.value = toSelect.value;
      toSelect.value = temp;
      loadExchangeRates(fromSelect.value);
    });
  }

  if (fromSelect) {
    fromSelect.addEventListener("change", () => {
      loadExchangeRates(fromSelect.value);
    });
  }

  if (toSelect) {
    toSelect.addEventListener("change", () => {
      renderCurrency();
    });
  }

  if (amountInput) {
    amountInput.addEventListener("input", () => {
      renderCurrency();
    });
  }
};

const bindDelegatedActions = () => {
  document.addEventListener("click", async (event) => {
    const saveButton = event.target.closest(".js-save-plan");
    if (saveButton) {
      const plan = decodePlan(saveButton.dataset.plan);
      togglePlan(plan);
      return;
    }

    const removeButton = event.target.closest(".js-remove-plan");
    if (removeButton) {
      const planId = removeButton.dataset.planId;
      if (!window.Swal) {
        state.plans = state.plans.filter((plan) => plan.id !== planId);
        savePlans();
        return;
      }
      Swal.fire({
        title: "Remove Plan?",
        text: "Are you sure you want to remove this plan?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, remove it!",
        cancelButtonText: "Cancel",
      }).then((result) => {
        if (result.isConfirmed) {
          state.plans = state.plans.filter((plan) => plan.id !== planId);
          savePlans();
          showToast("Removed from My Plans!", "success");
        }
      });
      return;
    }

    const startExploring = event.target.closest("#start-exploring-btn");
    if (startExploring) {
      showView("dashboard");
      return;
    }

    const setKeyButton = event.target.closest(".js-set-ticketmaster-key");
    if (setKeyButton) {
      const key = await requestTicketmasterKey();
      if (key) {
        loadEvents();
      }
    }
  });
};

const bindRouting = () => {
  window.addEventListener("popstate", (event) => {
    const view = event.state?.view || resolveViewFromPath(window.location.hash);
    showView(view, false);
  });
};

const initApp = async () => {
  loadPlans();
  updateDateTime();
  setInterval(updateDateTime, 60000);
  setInterval(updateLocalTime, 1000);

  bindNavigation();
  bindMobileMenu();
  bindCountryDropdown();
  bindFormActions();
  bindPlansActions();
  bindCurrencyActions();
  bindDelegatedActions();
  bindRouting();

  initYears();
  await populateCountries();
  updateSelections();
  updatePlanFilters();

  const initialView = resolveViewFromPath(window.location.hash);
  showView(initialView, false);
  setRoute(initialView, true);

  await Promise.all([loadHolidays(), loadLongWeekends(), loadEvents(), loadWeather(), loadSunTimes()]);
  await loadExchangeRates("USD");
};

initApp();
