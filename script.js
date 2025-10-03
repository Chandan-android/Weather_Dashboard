// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const weatherContent = document.getElementById('weatherContent');
const locationName = document.getElementById('locationName');
const currentDate = document.getElementById('currentDate');
const weatherIconImg = document.getElementById('weatherIconImg');
const currentTemp = document.getElementById('currentTemp');
const weatherCondition = document.getElementById('weatherCondition');
const feelsLike = document.getElementById('feelsLike');
const windSpeed = document.getElementById('windSpeed');
const humidity = document.getElementById('humidity');
const pressure = document.getElementById('pressure');
const visibility = document.getElementById('visibility');
const forecastGrid = document.getElementById('forecastGrid');

// API Configuration
// 🛑 IMPORTANT: PASTE YOUR VERIFIED OPENWEATHERMAP API KEY HERE.
// If you are still seeing 401 errors, this key is the problem.
const API_KEY = '0af17c9ca774e69aea386a0fe2549f60'; 
const API_BASE_URL = 'https://api.openweathermap.org/data/2.5';

// Initialize app
window.addEventListener('DOMContentLoaded', () => {
    console.log('Dashboard initializing...');
    
    // Check if API key is configured
    if (!API_KEY || API_KEY.trim() === '') {
        showError('API Key not configured! Please add your OpenWeatherMap API key in script.js file.');
        return;
    }
    
    setupEventListeners();
    updateDate();
    getUserLocation(); // <-- Fetches "our location" on load
});

// Setup event listeners
function setupEventListeners() {
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
}

// Update current date
function updateDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDate.textContent = new Date().toLocaleDateString('en-US', options);
}

// Get user's current location (Handles the "our location" request)
function getUserLocation() {
    console.log('Requesting user location...');
    if (navigator.geolocation) {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                console.log('Location obtained:', position.coords.latitude, position.coords.longitude);
                fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
            },
            (err) => {
                console.log('Geolocation error:', err.message);
                console.log('Falling back to default city: London');
                fetchWeather('London'); // Fallback to a known city
            }
        );
    } else {
        console.log('Geolocation not supported, using default city');
        fetchWeather('London');
    }
}

// Handle search (Handles the "other location" request)
function handleSearch() {
    const city = searchInput.value.trim();
    if (city) {
        console.log('Searching for city:', city);
        fetchWeather(city);
        searchInput.value = '';
    }
}

/**
 * Executes the fetch request and handles common errors.
 * @param {string} currentWeatherUrl The URL for the current weather API call.
 * @param {string} forecastUrl The URL for the 5-day forecast API call.
 */
async function executeFetch(currentWeatherUrl, forecastUrl) {
    showLoading();
    hideError();

    // Use a timestamp/cache-buster for the request to ensure fresh data and prevent 304 errors.
    const timestamp = new Date().getTime();
    
    const finalCurrentUrl = `${currentWeatherUrl}&_=${timestamp}`;
    const finalForecastUrl = `${forecastUrl}&_=${timestamp}`;

    try {
        const [currentResponse, forecastResponse] = await Promise.all([
            fetch(finalCurrentUrl, { cache: 'no-store' }),
            fetch(finalForecastUrl, { cache: 'no-store' })
        ]);

        console.log('Response Status:', currentResponse.status, forecastResponse.status);

        if (!currentResponse.ok || !forecastResponse.ok) {
            let errorStatus = currentResponse.status !== 200 ? currentResponse.status : forecastResponse.status;

            if (errorStatus === 401) {
                // This is the check that addresses the "unauthorized" error directly.
                throw new Error("❌ Invalid API Key. Please ensure your key is correct, active, and has no typos in script.js.");
            } else if (errorStatus === 404) {
                throw new Error("🌍 City not found. Please check the spelling and try again.");
            } else if (errorStatus === 429) {
                 throw new Error("⚠️ API request limit exceeded. Please wait 10 minutes.");
            }
            throw new Error(`Server error: ${errorStatus} ${currentResponse.statusText}`);
        }

        const currentData = await currentResponse.json();
        const forecastData = await forecastResponse.json();

        console.log('Weather data received successfully');

        displayWeatherData(currentData, forecastData);
        hideLoading();

    } catch (err) {
        console.error('Error fetching weather:', err);
        // Show the specific error message generated above or a generic fallback
        showError(err.message || 'Failed to fetch weather data. Please check your network and API key.');
        hideLoading();
    }
}


// Fetch weather by coordinates (Used by getUserLocation)
function fetchWeatherByCoords(lat, lon) {
    console.log(`Fetching weather for coordinates: ${lat}, ${lon}`);
    const currentWeatherUrl = `${API_BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    const forecastUrl = `${API_BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    executeFetch(currentWeatherUrl, forecastUrl);
}

// Fetch weather by city name (Used by handleSearch)
function fetchWeather(city) {
    console.log(`Fetching weather for city: ${city}`);
    // OpenWeatherMap's 'q' parameter accepts city names, which acts like an address search for weather data.
    const currentWeatherUrl = `${API_BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const forecastUrl = `${API_BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    executeFetch(currentWeatherUrl, forecastUrl);
}

// Display weather data
function displayWeatherData(current, forecast) {
    console.log('Displaying weather data...');
    
    // Update current weather with real-time data
    locationName.textContent = `${current.name}, ${current.sys.country}`;
    currentTemp.textContent = Math.round(current.main.temp);
    weatherCondition.textContent = current.weather[0].description.charAt(0).toUpperCase() + 
                                  current.weather[0].description.slice(1);
    feelsLike.textContent = `Feels like ${Math.round(current.main.feels_like)}°C`;
    windSpeed.textContent = `${Math.round(current.wind.speed * 3.6)} km/h`; // Convert m/s to km/h
    humidity.textContent = `${current.main.humidity}%`;
    pressure.textContent = `${current.main.pressure} hPa`;
    visibility.textContent = `${(current.visibility / 1000).toFixed(1)} km`;
    
    // Update weather icon from OpenWeatherMap
    const iconCode = current.weather[0].icon;
    weatherIconImg.src = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
    weatherIconImg.alt = current.weather[0].description;
    
    // Display last update time
    const lastUpdate = new Date(current.dt * 1000);
    const updateTime = lastUpdate.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    // Add last updated indicator
    const existingUpdate = document.querySelector('.last-update');
    if (existingUpdate) {
        existingUpdate.remove();
    }
    
    const updateIndicator = document.createElement('p');
    updateIndicator.className = 'last-update';
    updateIndicator.textContent = `Last updated: ${updateTime}`;
    updateIndicator.style.cssText = 'color: rgba(255, 255, 255, 0.7); font-size: 12px; margin-top: 8px;';
    feelsLike.parentElement.appendChild(updateIndicator);
    
    // --- CORRECTED FORECAST PROCESSING LOGIC (from previous review) ---
    
    // Group all 3-hour forecast items by day
    const dailyData = {};
    forecast.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        // Date key in YYYY-MM-DD format for consistent grouping regardless of time zone offsets
        const dateKey = date.toISOString().split('T')[0]; 
        
        if (!dailyData[dateKey]) {
            dailyData[dateKey] = [];
        }
        dailyData[dateKey].push(item);
    });

    // Process the next 5 full days (skip the current day's partial data)
    const dailyForecasts = Object.values(dailyData).slice(1, 6).map(dayEntries => {
        // Calculate min/max temperature for the day
        const tempMins = dayEntries.map(entry => entry.main.temp_min);
        const tempMaxs = dayEntries.map(entry => entry.main.temp_max);

        // Find the most frequent weather condition/icon
        const conditionCounts = {};
        dayEntries.forEach(entry => {
            const key = `${entry.weather[0].main}|${entry.weather[0].icon}`;
            conditionCounts[key] = (conditionCounts[key] || 0) + 1;
        });

        const mostFrequentConditionKey = Object.keys(conditionCounts).reduce((a, b) => 
            conditionCounts[a] > conditionCounts[b] ? a : b
        );
        const [mainCondition, icon] = mostFrequentConditionKey.split('|');

        // Use the date from the first entry of the day
        const date = new Date(dayEntries[0].dt * 1000);

        return {
            dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
            temp_max: Math.max(...tempMaxs),
            temp_min: Math.min(...tempMins),
            mainCondition: mainCondition,
            icon: icon
        };
    });
    
    console.log('Forecast days:', dailyForecasts.length);
    
    forecastGrid.innerHTML = '';
    dailyForecasts.forEach(day => {
        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="forecast-day">${day.dayName}</div>
            <div class="forecast-icon">
                <img src="https://openweathermap.org/img/wn/${day.icon}@2x.png" 
                     alt="${day.mainCondition}">
            </div>
            <div class="forecast-condition">${day.mainCondition}</div>
            <div class="forecast-temp-high">${Math.round(day.temp_max)}°</div>
            <div class="forecast-temp-low">${Math.round(day.temp_min)}°</div>
        `;
        forecastGrid.appendChild(card);
    });
    
    weatherContent.classList.remove('hidden');
    
    console.log('Weather display updated successfully');
}

// Show/hide loading
function showLoading() {
    loading.classList.remove('hidden');
    weatherContent.classList.add('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

// Show/hide error
function showError(message) {
    error.textContent = message;
    error.classList.remove('hidden');
    console.error('Error displayed:', message);
}

function hideError() {
    error.classList.add('hidden');
}