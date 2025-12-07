import axios from "axios";

/* Quick DOM selector */
const $ = id => document.getElementById(id);

/* BODY BACKGROUND ELEMENT */
const appBody = $("appBody");
const stars = $("stars");
const stars2 = $("stars2");

/* TIME-BASED BACKGROUND */
function applyTimeBackground() {
  const hour = new Date().getHours();

  stars.classList.add("hidden");
  stars2.classList.add("hidden");

  if (hour >= 5 && hour < 12) {
    appBody.className = "morning";
  } else if (hour >= 12 && hour < 17) {
    appBody.className = "day";
  } else if (hour >= 17 && hour < 20) {
    appBody.className = "evening";
  } else {
    appBody.className = "night";
    stars.classList.remove("hidden");
    stars2.classList.remove("hidden");
  }
}

applyTimeBackground();
setInterval(applyTimeBackground, 60000); // update every minute




/* ========== WEATHER LOGIC (same as previous version) ========== */
/* (I keep it clean and working) */

const cityInput = $("cityInput");
const searchBtn = $("searchBtn");
const loader = $("loader");

const searchResult = $("searchResult");
const cityName = $("cityName");
const condition = $("condition");
const temperature = $("temperature");
const searchDetails = $("searchDetails");

const forecastRow = $("forecast");
const hourlyStrip = $("hourlyStrip");

const continentSelect = $("continentSelect");
const countrySelect = $("countrySelect");
const locCityInput = $("locCityInput");
const locCityBtn = $("locCityBtn");

const locationWeather = $("locationWeather");
const locCityName = $("locCityName");
const locCondition = $("locCondition");
const locTemperature = $("locTemperature");
const locDetails = $("locDetails");

let hourlyChart = null;

/* Weather Description */
function desc(code) {
  if (code === 0) return { label: "Clear Sky", short: "Sunny" };
  if ([1, 2].includes(code)) return { label: "Partly Cloudy", short: "Cloudy" };
  if ([3].includes(code)) return { label: "Overcast", short: "Overcast" };
  if ([45, 48].includes(code)) return { label: "Fog", short: "Fog" };
  if ([51, 53, 55].includes(code)) return { label: "Drizzle", short: "Drizzle" };
  if ([61, 63, 65, 80, 81, 82].includes(code)) return { label: "Rain", short: "Rain" };
  if ([71, 73, 75, 77].includes(code)) return { label: "Snow", short: "Snow" };
  if ([95, 96, 99].includes(code)) return { label: "Thunderstorm", short: "Storm" };
  return { label: "Unknown", short: "--" };
}

function iconKey(code) {
  if (code === 0) return "CLEAR_DAY";
  if ([1, 2].includes(code)) return "PARTLY_CLOUDY_DAY";
  if ([3, 45, 48].includes(code)) return "CLOUDY";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "RAIN";
  if ([71, 73, 75, 77].includes(code)) return "SNOW";
  if ([95, 96, 99].includes(code)) return "SLEET";
  return "CLOUDY";
}

function applyIcon(canvasId, code) {
  setTimeout(() => {
    const sky = new Skycons({ color: "#000" });
    sky.add(canvasId, Skycons[iconKey(code)]);
    sky.play();
  }, 50);
}

/* Geocode */
async function geocode(q) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
  const res = await axios.get(url);
  if (!res.data.length) return null;

  const p = res.data[0];
  return {
    name: p.display_name.split(",")[0],
    country: p.address?.country || "",
    latitude: parseFloat(p.lat),
    longitude: parseFloat(p.lon)
  };
}

/* Weather API */
async function fetchWeather(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current_weather=true&timezone=auto` +
    `&hourly=temperature_2m,weathercode,windspeed_10m` +
    `&daily=weathercode,temperature_2m_max,temperature_2m_min`;
  return (await axios.get(url)).data;
}

function chip(txt) {
  const div = document.createElement("div");
  div.className = "chip";
  div.textContent = txt;
  return div;
}

/* Forecast */
function showForecast(d) {
  forecastRow.innerHTML = "";
  d.time.forEach((t, i) => {
    const date = new Date(t).toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric"
    });
    const info = desc(d.weathercode[i]);

    const card = document.createElement("div");
    card.className = "forecast-day";
    card.innerHTML = `
      <h4>${date}</h4>
      <div>${d.temperature_2m_max[i]}° / ${d.temperature_2m_min[i]}°</div>
      <div>${info.short}</div>
    `;
    forecastRow.appendChild(card);
  });
}

/* Hourly */
function showHourlyStrip(hourly, tz) {
  hourlyStrip.innerHTML = "";
  let count = 0;
  const now = Date.now();

  hourly.time.forEach((timeStr, i) => {
    if (count >= 24) return;

    const t = new Date(timeStr).getTime();
    if (t >= now) {
      const time = new Date(timeStr).toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: tz
      });

      const info = desc(hourly.weathercode[i]);

      const card = document.createElement("div");
      card.className = "hour-card";
      card.innerHTML = `
        <div>${time}</div>
        <div>${hourly.temperature_2m[i]}°C</div>
        <div>${info.short}</div>
      `;
      hourlyStrip.appendChild(card);
      count++;
    }
  });
}

/* Chart */
function showHourlyChart(hourly, tz) {
  const ctx = $("hourlyChart").getContext("2d");

  const labels = [];
  const temps = [];
  const now = Date.now();

  hourly.time.forEach((timeStr, i) => {
    if (temps.length >= 24) return;

    const t = new Date(timeStr).getTime();
    if (t >= now) {
      labels.push(
        new Date(timeStr).toLocaleTimeString(undefined, {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: tz
        })
      );
      temps.push(hourly.temperature_2m[i]);
    }
  });

  if (hourlyChart) hourlyChart.destroy();

  hourlyChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        data: temps,
        borderColor: "#0a84ff",
        backgroundColor: "rgba(10,132,255,0.25)",
        borderWidth: 3,
        tension: 0.3,
        pointRadius: 0
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { x: { ticks: { maxTicksLimit: 6 } } }
    }
  });
}

/* Search */
searchBtn.onclick = async () => {
  const q = cityInput.value.trim();
  if (!q) return;

  loader.classList.remove("hidden");

  const geo = await geocode(q);
  if (!geo) {
    loader.classList.add("hidden");
    alert("Location not found.");
    return;
  }

  const w = await fetchWeather(geo.latitude, geo.longitude);

  cityName.textContent = `${geo.name}, ${geo.country}`;
  condition.textContent = desc(w.current_weather.weathercode).label;
  temperature.textContent = `${w.current_weather.temperature}°C`;

  applyIcon("iconCanvas", w.current_weather.weathercode);

  searchDetails.innerHTML = "";
  searchDetails.appendChild(chip(`Wind: ${w.current_weather.windspeed} km/h`));

  showForecast(w.daily);
  showHourlyChart(w.hourly, w.timezone);
  showHourlyStrip(w.hourly, w.timezone);

  searchResult.classList.remove("hidden");
  loader.classList.add("hidden");
};

/* CONTINENT -> COUNTRY */
const CONTINENTS = {
  Europe: [
    { code: "GB", name: "United Kingdom" },
    { code: "FR", name: "France" },
    { code: "IT", name: "Italy" },
    { code: "DE", name: "Germany" }
  ],
  Asia: [
    { code: "IN", name: "India" },
    { code: "JP", name: "Japan" },
    { code: "CN", name: "China" },
    { code: "SG", name: "Singapore" }
  ]
};

Object.keys(CONTINENTS).forEach(cont => {
  const op = document.createElement("option");
  op.value = cont;
  op.textContent = cont;
  continentSelect.appendChild(op);
});

/* Load Countries */
continentSelect.onchange = () => {
  countrySelect.innerHTML = `<option value="">Country</option>`;
  locCityInput.disabled = true;
  locCityBtn.disabled = true;

  if (!continentSelect.value) {
    countrySelect.disabled = true;
    return;
  }

  const list = CONTINENTS[continentSelect.value];
  countrySelect.disabled = false;

  list.forEach(c => {
    const o = document.createElement("option");
    o.value = c.code;
    o.textContent = c.name;
    countrySelect.appendChild(o);
  });
};

/* Enable city input */
countrySelect.onchange = () => {
  const ready = !!countrySelect.value;
  locCityInput.disabled = !ready;
  locCityBtn.disabled = !ready;
};

locCityBtn.onclick = async () => {
  const q = locCityInput.value.trim();
  const cc = countrySelect.value;

  if (!q || !cc) return;

  const geo = await geocode(`${q}, ${cc}`);

  if (!geo) return alert("City not found.");

  const w = await fetchWeather(geo.latitude, geo.longitude);

  locCityName.textContent = `${geo.name}, ${geo.country}`;
  locCondition.textContent = desc(w.current_weather.weathercode).label;
  locTemperature.textContent = `${w.current_weather.temperature}°C`;

  applyIcon("locIconCanvas", w.current_weather.weathercode);

  locDetails.innerHTML = "";
  locDetails.appendChild(chip(`Wind: ${w.current_weather.windspeed} km/h`));

  locationWeather.classList.remove("hidden");
};
