
const { fetchMealDB } = require("../services/mealService");

describe("Meal Service Tests", () => {
    beforeEach(() => {
        global.fetch = jest.fn();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("should fetch recipes successfully", async () => {
        const mockData = {
            meals: [{ idMeal: "52795", strMeal: "Chicken Handi" }]
        };

        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => mockData
        });

        const result = await fetchMealDB("search.php?s=chicken");

        expect(result.data).toEqual(mockData);
        expect(result.fromCache).toBe(false);
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    test("should return cached data without another API request", async () => {
        const mockData = {
            meals: [{ idMeal: "53358", strMeal: "Chicken Mandi" }]
        };

        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => mockData
        });

        const endpoint = "search.php?s=cache-test";

        await fetchMealDB(endpoint);
        const result = await fetchMealDB(endpoint);

        expect(result.data).toEqual(mockData);
        expect(result.fromCache).toBe(true);
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    test("should not cache random recipes", async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ meals: [{ idMeal: "1" }] })
        });

        await fetchMealDB("random.php");
        await fetchMealDB("random.php");

        expect(global.fetch).toHaveBeenCalledTimes(2);
    });

    test("should throw an error when TheMealDB returns a server error", async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 500
        });

        await expect(
            fetchMealDB("lookup.php?i=999999", 0)
        ).rejects.toThrow("TheMealDB returned status 500");
    });

    test("should throw an error when the API rate limit is exceeded", async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 429,
            headers: {
                get: () => null
            }
        });

        await expect(
            fetchMealDB("search.php?s=rate-test", 0)
        ).rejects.toThrow("TheMealDB rate limit exceeded");
    });

    test("should handle network connection errors", async () => {
        global.fetch.mockRejectedValue(
            new Error("Network connection failed")
        );

        await expect(
            fetchMealDB("search.php?s=network-test", 0)
        ).rejects.toThrow("Network connection failed");
    });
});
