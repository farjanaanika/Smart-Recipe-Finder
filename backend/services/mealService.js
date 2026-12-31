
const NodeCache = require("node-cache");

const mealCache = new NodeCache({
    stdTTL: 300,
    checkperiod: 60
});

const BASE_URL = "https://www.themealdb.com/api/json/v1/1/";

const sleep = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

async function fetchMealDB(endpoint, retries = 2) {

    const isRandom = endpoint.startsWith("random.php");
    const cacheKey = endpoint;

    // Do not cache random recipes.
    const cachedData = isRandom
        ? undefined
        : mealCache.get(cacheKey);

    if (cachedData) {
        return {
            data: cachedData,
            fromCache: true
        };
    }

    let lastError;

    for (let attempt = 0; attempt <= retries; attempt++) {

        try {

            // Add a unique parameter to random requests.
            const requestUrl = isRandom
                ? `${BASE_URL}${endpoint}?_=${Date.now()}_${Math.random()}`
                : `${BASE_URL}${endpoint}`;

            const response = await fetch(requestUrl);

            if (response.status === 429) {

                if (attempt === retries) {
                    throw new Error(
                        "TheMealDB rate limit exceeded. Please try again later."
                    );
                }

                const retryAfter = Number(
                    response.headers.get("Retry-After")
                );

                const waitTime = retryAfter > 0
                    ? retryAfter * 1000
                    : 1000 * (2 ** attempt);

                await sleep(waitTime);
                continue;
            }

            if (!response.ok) {
                throw new Error(
                    `TheMealDB returned status ${response.status}`
                );
            }

            const data = await response.json();

            // Cache normal API responses only.
            if (!isRandom) {
                mealCache.set(cacheKey, data);
            }

            return {
                data,
                fromCache: false
            };

        } catch (error) {

            lastError = error;

            if (
                attempt < retries &&
                !error.message.includes("rate limit")
            ) {
                await sleep(1000 * (2 ** attempt));
                continue;
            }

            break;
        }
    }

    // Use cached data as fallback for non-random requests.
    const fallbackData = isRandom
        ? undefined
        : mealCache.get(cacheKey);

    if (fallbackData) {
        return {
            data: fallbackData,
            fromCache: true,
            degraded: true
        };
    }

    throw lastError || new Error(
        "Unable to connect to TheMealDB."
    );
}

module.exports = {
    fetchMealDB
};
