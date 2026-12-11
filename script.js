
let userLatitude = null;
let userLongitude = null;
const nerBounds = L.latLngBounds(
    [21.5, 87.5],
    [29.5, 97.8]
);

const map = L.map('map', {
    maxBounds: nerBounds.pad(0.08),
    maxBoundsViscosity: 1,
    minZoom: 6
});

//map.fitBounds(nerBounds);
  
      // India states GeoJSON ko fetch karke sirf North East 8 states filter karna
fetch('https://raw.githubusercontent.com/Subhash9325/GeoJson-Data-of-Indian-States/master/Indian_States')
  .then(response => response.json())
  .then(data => {
    const neStatesNames = [
      "Assam", "Meghalaya", "Arunachal Pradesh", 
      "Nagaland", "Manipur", "Mizoram", "Tripura", "Sikkim"
    ];

    L.geoJSON(data, {
      filter: function(feature) {
        // Sirf 8 North East states ko allow karega
        return neStatesNames.includes(feature.properties.NAME_1 || feature.properties.st_nm);
      },
      style: function(feature) {
        return {
          color: "#2b8a3e",       // Border color (Greenish line)
          weight: 2,
          fillColor: "#a3e635",   // Haldi/Light green shade
          fillOpacity: 0.35
        };
      },
      onEachFeature: function(feature, layer) {
        const stateName = feature.properties.NAME_1 || feature.properties.st_nm;
        layer.bindPopup(`<b>${stateName}</b><br>Region: North East India`);
      }
    }).addTo(map);
  })
  .catch(err => console.error("GeoJSON load nahi hua:", err));

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
});
function getLiveLocation() {
    const status = document.getElementById("locationStatus");
    const coordinates = document.getElementById("coordinates");

    status.textContent = "📍 Detecting location...";

    if (!navigator.geolocation) {
        status.textContent = "❌ Geolocation is not supported.";
        return;
    }

    navigator.geolocation.getCurrentPosition(
        function(position) {
            userLatitude = position.coords.latitude;
            userLongitude = position.coords.longitude;

            status.textContent = "✅ Live location detected.";

            coordinates.textContent =
                "Latitude: " + userLatitude.toFixed(6) +
                " | Longitude: " + userLongitude.toFixed(6);
        },
        function(error) {
            status.textContent =
                "❌ Location permission denied or unavailable.";
            console.log(error);
        },
        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}
function checkRisk() {
    const result = document.getElementById("riskResult");

  const location =
    userLatitude !== null && userLongitude !== null
        ? userLatitude.toFixed(6) + ", " + userLongitude.toFixed(6)
        : "Live location not detected";
    const score = window.weatherRiskScore ?? 0;

    let riskLevel;
    let message;

    if (score >= 70) {
        riskLevel = "HIGH";
        message = "⚠️ High rainfall/humidity conditions detected. Stay alert.";
    }
    else if (score >= 40) {
        riskLevel = "MEDIUM";
        message = "Moderate weather conditions detected. Monitor the area.";
    }
    else {
        riskLevel = "LOW";
        message = "Current weather conditions indicate lower risk.";
    }

    let riskClass;

    if (riskLevel === "HIGH") {
        riskClass = "high-risk";
    }
    else if (riskLevel === "MEDIUM") {
        riskClass = "medium-risk";
    }
    else {
        riskClass = "low-risk";
    }

    result.innerHTML = `
        <h2>⚠️ LANDSLIDE WARNING</h2>
        <h3 class="${riskClass}">${riskLevel} RISK</h3>
        <p>📍 Location: <strong>${location}</strong></p>
        <p>${message}</p>
        <p><strong>Risk Score: ${score}%</strong></p>
        <p>Please stay alert and follow local authorities.</p>
    `;
    if (riskLevel === "HIGH") {
    triggerWarningSMS();
}
}

map.fitBounds(nerBounds);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);
// NORTH EAST INDIA - 8 STATES MAP

const nerStates = [
    "Arunachal Pradesh",
    "Assam",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Sikkim",
    "Tripura"
];

// Load real state boundaries from GeoJSON
const geoJsonURL =
    "https://raw.githubusercontent.com/iamaanahmad/GeoJson-of-Indian-States/master/indian-states.geojson";

let nerBoundaryLayer;

fetch(geoJsonURL)
    .then(response => {
        if (!response.ok) {
            throw new Error("GeoJSON loading failed");
        }
        return response.json();
    })
    .then(async data => {

        const filteredStates = {
            type: "FeatureCollection",
            features: data.features.filter(feature =>
                nerStates.includes(feature.properties.name)
            )
        };

        if (filteredStates.features.length !== 8) {
            throw new Error("All 8 states were not found");
        }
       let riskByState = {};
        try {
            const riskRes = await fetch("https://landslide-1-0d4j.onrender.com/api/states-risk");
            const riskData = await riskRes.json();
            const list = riskData.data || [];
            list.forEach(s => {
                riskByState[s.name || s.state] = s.risk || s.level;
            });
        } catch (e) {
            console.error("Risk data load failed:", e);
        }

        function riskColor(risk) {
            const r = String(risk || "").toLowerCase();
            if (r === "high") return "#dc2626";
            if (r === "moderate" || r === "medium") return "#facc15";
            if (r === "low") return "#22c55e";
            return "#9ca3af";
        }
        nerBoundaryLayer = L.geoJSON(filteredStates, {

           style: function(feature) {
            const color = riskColor(riskByState[feature.properties.name]);
            return {
                color: "#14532d",
                weight: 1,
                fillColor: color,
                fillOpacity: 0.15
            };
        },

            onEachFeature: function(feature, layer) {

                const stateName = feature.properties.name;

                layer.bindPopup(
                    "<strong>" + stateName + "</strong>"
                );

                layer.on("click", function() {
                    map.fitBounds(layer.getBounds());
                });
            }

        }).addTo(map);

        const bounds = nerBoundaryLayer.getBounds();

        map.fitBounds(bounds, {
            padding: [20, 20]
        });

        map.setMaxBounds(bounds.pad(0.15));
        map.options.maxBoundsViscosity = 1;

        console.log("North East 8 states loaded successfully");

    })
    .catch(error => {
        console.error("Map Error:", error);
    });

// User location marker
let marker = L.marker([27.5330, 88.5122])
    .addTo(map)
    .bindPopup("Landslide Monitoring Location");

const WEATHER_API_KEY = "2e0ba1ba6bb84fd588e92535261112";

async function getWeather() {
    if (userLatitude === null || userLongitude === null) return;

    try {
        const url = `https://api.weatherapi.com/v1/forecast.json?key=${WEATHER_API_KEY}&q=${userLatitude},${userLongitude}&days=7&aqi=no&alerts=no`;
        const response = await fetch(url);
        if (!response.ok) throw new Error("WeatherAPI failed");
        const data = await response.json();

        const temperature = data.current.temp_c;
        const humidity = data.current.humidity;
        const rainfall = data.current.precip_mm;

        let riskScore = Math.min(100, Math.round((rainfall * 2.5) + (humidity * 0.4)));
        window.weatherRiskScore = riskScore;

        let weatherRiskLevel = riskScore >= 70 ? "HIGH" : riskScore >= 40 ? "MEDIUM" : "LOW";

        document.getElementById("temperature").textContent = temperature + "°C";
        document.getElementById("humidity").textContent = humidity + "%";
        document.getElementById("rainfall").textContent = rainfall.toFixed(1) + " mm";

        const riskElement = document.getElementById("riskLevel");
        if (riskElement) {
            riskElement.textContent = weatherRiskLevel;
            riskElement.className = "";
            if (weatherRiskLevel === "HIGH") riskElement.classList.add("high-risk");
            else if (weatherRiskLevel === "MEDIUM") riskElement.classList.add("medium-risk");
            else riskElement.classList.add("low-risk");
        }

        const riskScoreEl = document.getElementById("riskScore");
        if (riskScoreEl) {
            riskScoreEl.textContent = riskScore + "%";
        }

        // 7-Day Forecast bhi isi response se turant load ho jayega
        renderForecastCards(data.forecast.forecastday);
        saveUserLocation();
    } catch (error) {
        console.error("Weather Error:", error);
        document.getElementById("temperature").textContent = "Unable to load";
        document.getElementById("humidity").textContent = "Unable to load";
        document.getElementById("rainfall").textContent = "Unable to load";
    }
}

function renderForecastCards(forecastDays) {
    const box = document.getElementById("forecast");
    if (!box) return;

    const colors = { High: "#dc2626", Moderate: "#facc15", Low: "#22c55e" };
    box.style.display = "flex";
    box.style.gap = "10px";
    box.style.overflowX = "auto";
    box.style.justifyContent = "center";
    box.style.flexWrap = "wrap";

    box.innerHTML = forecastDays.map(item => {
        const rain = item.day.totalprecip_mm;
        const temp = item.day.maxtemp_c;
        const risk = rain >= 40 ? "High" : rain >= 15 ? "Moderate" : "Low";
        const day = new Date(item.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

        return `<div style="background:${colors[risk]};padding:10px;border-radius:8px;min-width:95px;text-align:center;color:#111;font-size:13px;">
            <b>${day}</b><br>🌡️ ${temp}°C<br>🌧️ ${rain} mm<br><b>${risk}</b></div>`;
    }).join("");
}

async function loadForecast() {
    // getWeather() ke andar hi forecast render ho jata hai
}
function triggerWarningSMS() {

    const user = localStorage.getItem("user");

    if (!user) {
        console.log("No registered user found.");
        return;
    }

    const userData = JSON.parse(user);

    const mobile = userData.mobile;

    // Last 4 digits only for privacy
    const maskedMobile =
        "******" + mobile.slice(-4);

    const smsMessage =
        "LANDSLIDE WARNING: High landslide risk detected in your registered area. Please move to a safer location and follow local authorities' instructions.";

    console.log("⚠️ DEMO SMS SENT");
    console.log("Mobile:", mobile);
    console.log("Message:", smsMessage);

    // Demo SMS notification
    const smsBox = document.createElement("div");

    smsBox.style.marginTop = "15px";
    smsBox.style.padding = "15px";
    smsBox.style.border = "2px solid red";
    smsBox.style.borderRadius = "10px";
    smsBox.style.background = "#fff0f0";

    smsBox.innerHTML = `
        <h3>📱 SMS Alert — DEMO</h3>

        <p>
            <strong>Status:</strong> ✅ SMS Sent
        </p>

        <p>
            <strong>Registered Mobile:</strong>
            ${maskedMobile}
        </p>

        <p>
            <strong>Message:</strong><br>
            ${smsMessage}
        </p>

        <small>
            ⚠️ Demo Mode — No real SMS service connected yet.
        </small>
    `;

    const result = document.getElementById("riskResult");
          
    if (result) {
        result.appendChild(smsBox);
    }

}

function getLiveLocation() {

    const status = document.getElementById("locationStatus");
    const coordinates = document.getElementById("coordinates");

    if (!navigator.geolocation) {
        status.textContent = "❌ Location is not supported by this browser.";
        return;
    }

    status.textContent = "📍 Detecting your live location...";

    navigator.geolocation.getCurrentPosition(
        function(position) {

            userLatitude = position.coords.latitude;
            userLongitude = position.coords.longitude;

            status.textContent = "✅ Live location detected.";

            coordinates.textContent =
                "Latitude: " + userLatitude.toFixed(6) +
                " | Longitude: " + userLongitude.toFixed(6);
             getWeather();

map.setView([userLatitude, userLongitude], 13);

marker.setLatLng([userLatitude, userLongitude])
    .setPopupContent("📍 Your Live Location - Landslide Monitoring")
    .openPopup();
            // Save location for current browser
            localStorage.setItem(
                "userLocation",
                JSON.stringify({
                    latitude: userLatitude,
                    longitude: userLongitude
                })
            );

        },

        function(error) {

            if (error.code === 1) {
                status.textContent =
                    "❌ Location permission denied. Please allow location access.";
            }
            else if (error.code === 2) {
                status.textContent =
                    "❌ Location unavailable.";
            }
            else if (error.code === 3) {
                status.textContent =
                    "❌ Location request timed out.";
            }
            else {
                status.textContent =
                    "❌ Unable to detect location.";
            }

        },

        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}


// Location button
const getLocationBtn =
    document.getElementById("getLocationBtn");

if (getLocationBtn) {

    getLocationBtn.addEventListener(
        "click",
        getLiveLocation
    );

}


// Automatically load saved location
const savedLocation =
    localStorage.getItem("userLocation");

if (savedLocation) {

    const locationData =
        JSON.parse(savedLocation);

    userLatitude = locationData.latitude;
    userLongitude = locationData.longitude;

    const status =
        document.getElementById("locationStatus");

    const coordinates =
        document.getElementById("coordinates");

    if (status && coordinates) {

        status.textContent =
            "✅ Saved location loaded.";

        coordinates.textContent =
            "Latitude: " +
            userLatitude.toFixed(6) +
            " | Longitude: " +
            userLongitude.toFixed(6);

    }

} 
async function searchLocation() {
    const searchText =
        document.getElementById("searchLocation").value.trim();

    if (searchText === "") {
        alert("Please enter a location.");
        return;
    }

    try {
        const url =
            "https://nominatim.openstreetmap.org/search" +
            "?q=" +
            encodeURIComponent(searchText + ", India") +
            "&format=json" +
            "&addressdetails=1" +
            "&limit=5" +
            "&countrycodes=in";

        const response = await fetch(url, {
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error("Location search failed");
        }

        const data = await response.json();

        if (!data || data.length === 0) {
            alert(
                "Location not found in India. Please try another location."
            );
            return;
        }

        const location = data[0];

        userLatitude = parseFloat(location.lat);
        userLongitude = parseFloat(location.lon);

        map.setView(
            [userLatitude, userLongitude],
            13
        );

        marker.setLatLng([
            userLatitude,
            userLongitude
        ])
        .setPopupContent(
            "📍 " + location.display_name
        )
        .openPopup();

        document.getElementById("locationStatus").textContent =
            "✅ Searched location selected.";

        document.getElementById("coordinates").textContent =
            "Latitude: " +
            userLatitude.toFixed(6) +
            " | Longitude: " +
            userLongitude.toFixed(6);

        getWeather();

    } catch (error) {
        console.error("Search Error:", error);

        alert(
            "Unable to search location. Please try again."
        );
    }
}
async function loadForecast() {
    if (userLatitude === null || userLongitude === null) return;
    const box = document.getElementById("forecast");
    try {
        let days = [];
        try {
            const res = await fetch(`/api/forecast?lat=${userLatitude}&lon=${userLongitude}`);
            if (!res.ok) throw new Error("Backend forecast failed");
            const data = await res.json();
            if (!data.days) throw new Error("Invalid forecast data");
            days = data.days;
        } catch (backendErr) {
            // Fallback: Direct Open-Meteo 7-Day Forecast
            const directUrl = `https://api.open-meteo.com/v1/forecast?latitude=${userLatitude}&longitude=${userLongitude}&daily=precipitation_sum,temperature_2m_max&hourly=soil_moisture_0_to_7cm&past_days=3&forecast_days=7&timezone=auto`;
            const directRes = await fetch(directUrl);
            const d = await directRes.json();

            const dates = d.daily.time;
            const rain = d.daily.precipitation_sum.map(r => r || 0);
            const temp = d.daily.temperature_2m_max;
            const soilH = d.hourly.soil_moisture_0_to_7cm;

            for (let i = 3; i < dates.length; i++) {
                const past3 = rain[i - 3] + rain[i - 2] + rain[i - 1];
                const vals = soilH.slice(i * 24, (i + 1) * 24).filter(v => v !== null);
                const soil = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0.3;
                const score = rain[i] + 0.5 * past3 + soil * 30;
                const risk = score >= 50 ? "High" : score >= 25 ? "Moderate" : "Low";
                days.push({
                    date: dates[i],
                    rain: Number(rain[i].toFixed(1)),
                    temp: temp[i],
                    risk: risk
                });
            }
        }

        const colors = { High: "#dc2626", Moderate: "#facc15", Low: "#22c55e" };
        box.innerHTML = days.map(d => {
            const day = new Date(d.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
            return `<div style="background:${colors[d.risk]};padding:8px;border-radius:8px;min-width:80px;text-align:center;color:#111">
                <b>${day}</b><br>🌡️ ${d.temp}°C<br>🌧️ ${d.rain} mm<br>${d.risk}</div>`;
        }).join("");
    } catch (e) {
        box.textContent = "Forecast load नहीं हुआ";
        console.error("Forecast error:", e);
    }
}
async function saveUserLocation() {
    const email = localStorage.getItem("userEmail");
    if (!email || userLatitude === null || userLongitude === null) return;
    try {
        await fetch("https://landslide-1-0d4j.onrender.com/api/update-location", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, lat: userLatitude, lon: userLongitude })
        });
    } catch (e) {
        console.error("Location save error:", e);
    }
}
