const express = require("express");
const request = require("supertest");

jest.mock("../services/mealService", () => ({
    fetchMealDB: jest.fn()
}));

jest.mock("../models/Recipe", () => ({
    find: jest.fn(),
    aggregate: jest.fn(),
    findOne: jest.fn(),
    bulkWrite: jest.fn()
}));

const { fetchMealDB } = require("../services/mealService");
const Recipe = require("../models/Recipe");
const mealRoutes = require("../routes/mealRoutes");

const app = express();
app.use(express.json());
app.use("/api/meals", mealRoutes);

app.use((err, req, res, next) => {
    res.status(500).json({ message: err.message });
});

describe("Meal Routes API Tests", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("should return 400 when search query is missing", async () => {
        const response = await request(app).get("/api/meals/search");

        expect(response.status).toBe(400);
    });

    test("should return 400 when ingredient name is missing", async () => {
        const response = await request(app).get("/api/meals/ingredient");

        expect(response.status).toBe(400);
    });

    test("should return 400 for an invalid recipe ID", async () => {
        const response = await request(app).get("/api/meals/abc");

        expect(response.status).toBe(400);
    });

    test("should return recipes from MongoDB search", async () => {
        const mockMeal = {
            idMeal: "52795",
            strMeal: "Chicken Handi"
        };

        Recipe.find.mockReturnValue({
            sort: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue([
                { rawMeal: mockMeal }
            ])
        });

        const response = await request(app)
            .get("/api/meals/search?q=chicken");

        expect(response.status).toBe(200);
        expect(response.body.meals).toBeDefined();
        expect(Recipe.find).toHaveBeenCalled();
        expect(fetchMealDB).not.toHaveBeenCalled();
    });

    test("should return recipes from TheMealDB when MongoDB has no results", async () => {
        const mockMeal = {
            idMeal: "52795",
            strMeal: "Chicken Handi",
            strIngredient1: "Chicken"
        };

        Recipe.find.mockReturnValue({
            sort: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue([])
        });

        fetchMealDB.mockResolvedValue({
            data: { meals: [mockMeal] },
            fromCache: false
        });

        Recipe.bulkWrite.mockResolvedValue({});

        const response = await request(app)
            .get("/api/meals/search?q=chicken");

        expect(response.status).toBe(200);
        expect(fetchMealDB).toHaveBeenCalled();
        expect(Recipe.bulkWrite).toHaveBeenCalled();
    });

    test("should return a random recipe successfully", async () => {
        fetchMealDB.mockResolvedValue({
            data: {
                meals: [{
                    idMeal: "52795",
                    strMeal: "Chicken Handi"
                }]
            },
            fromCache: false
        });

        Recipe.bulkWrite.mockResolvedValue({});

        const response = await request(app)
            .get("/api/meals/random");

        expect(response.status).toBe(200);
        expect(response.headers["cache-control"]).toBe("no-store");
        expect(response.headers["x-cache"]).toBe("BYPASS");
        expect(fetchMealDB).toHaveBeenCalledWith("random.php");
    });

    test("should return a recipe from MongoDB by ID", async () => {
        const mockMeal = {
            idMeal: "52795",
            strMeal: "Chicken Handi"
        };

        Recipe.findOne.mockReturnValue({
            lean: jest.fn().mockResolvedValue({
                rawMeal: mockMeal
            })
        });

        const response = await request(app)
            .get("/api/meals/52795");

        expect(response.status).toBe(200);
        expect(fetchMealDB).not.toHaveBeenCalled();
        expect(Recipe.findOne).toHaveBeenCalled();
    });
});