const express = require("express");
const Joi = require("joi");
const { fetchMealDB } = require("../services/mealService");
const Recipe = require("../models/Recipe");

const router = express.Router();

const searchSchema = Joi.string().trim().min(1).max(100).required();
const nameSchema = Joi.string().trim().min(1).max(80).required();
const idSchema = Joi.string().pattern(/^\d{1,12}$/).required();

function validateQuery(schema, value, res) {
    const { error } = schema.validate(value);

    if (error) {
        res.status(400).json({
            message: error.details[0].message
        });
        return false;
    }

    return true;
}

// Extract ingredients from TheMealDB recipe data.
function extractIngredients(meal) {
    const ingredients = [];

    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];

        if (ingredient && ingredient.trim()) {
            ingredients.push(ingredient.trim().toLowerCase());
        }
    }

    return ingredients;
}

// Save recipes to MongoDB.

async function saveRecipes(meals) {
    if (!Array.isArray(meals) || meals.length === 0) {
        return;
    }

    const operations = [];

    // Fetch complete recipe details because filter/search
    // endpoints often return only basic recipe information.
    for (const meal of meals) {
        if (!meal.idMeal) continue;

        let fullMeal = meal;

        if (!meal.strIngredient1) {
            try {
                const details = await fetchMealDB(
                    `lookup.php?i=${encodeURIComponent(meal.idMeal)}`
                );

                if (details.data.meals && details.data.meals.length > 0) {
                    fullMeal = details.data.meals[0];
                }
            } catch (error) {
                console.error(
                    `Could not load recipe ${meal.idMeal}:`,
                    error.message
                );
                continue;
            }
        }

        operations.push({
            updateOne: {
                filter: { idMeal: String(fullMeal.idMeal) },
                update: {
                    $set: {
                        idMeal: String(fullMeal.idMeal),
                        strMeal: fullMeal.strMeal,
                        strCategory: fullMeal.strCategory || "",
                        strArea: fullMeal.strArea || "",
                        strInstructions: fullMeal.strInstructions || "",
                        ingredients: extractIngredients(fullMeal),
                        rawMeal: fullMeal
                    }
                },
                upsert: true
            }
        });
    }

    if (operations.length > 0) {
        await Recipe.bulkWrite(operations);
        console.log(`Saved ${operations.length} complete recipes to MongoDB.`);
    }
}

// MongoDB text search with TheMealDB fallback.
router.get("/search", async (req, res, next) => {
    try {
        const query = req.query.q;

        if (!validateQuery(searchSchema, query, res)) return;

        const recipes = await Recipe.find(
            { $text: { $search: query } },
            { score: { $meta: "textScore" } }
        )
            .sort({ score: { $meta: "textScore" } })
            .limit(20)
            .lean();

        if (recipes.length > 0) {
            res.set("X-Database-Query", "MongoDB-Text-Index");
            res.set("X-Cache", "DATABASE");
            return res.json({
                meals: recipes.map(recipe => recipe.rawMeal).filter(Boolean)
            });
        }

        const result = await fetchMealDB(
            `search.php?s=${encodeURIComponent(query)}`
        );

        await saveRecipes(result.data.meals);

        res.set("X-Database-Query", "TheMealDB-Fallback");
        res.set("X-Cache", result.fromCache ? "HIT" : "MISS");

        return res.json(result.data);

    } catch (error) {
        next(error);
    }
});

// Ingredient search using MongoDB aggregation.
router.get("/ingredient", async (req, res, next) => {
    try {
        const ingredient = req.query.name;

        if (!validateQuery(nameSchema, ingredient, res)) return;

        const normalized = ingredient.trim().toLowerCase();

        const recipes = await Recipe.aggregate([
            { $match: { ingredients: normalized } },
            { $limit: 20 },
            { $project: { _id: 0, rawMeal: 1 } }
        ]);

        if (recipes.length > 0) {
            res.set("X-Database-Query", "MongoDB-Aggregation");
            res.set("X-Cache", "DATABASE");

            return res.json({
                meals: recipes.map(recipe => recipe.rawMeal).filter(Boolean)
            });
        }

        const result = await fetchMealDB(
            `filter.php?i=${encodeURIComponent(ingredient)}`
        );

        await saveRecipes(result.data.meals);

        res.set("X-Database-Query", "TheMealDB-Fallback");
        res.set("X-Cache", result.fromCache ? "HIT" : "MISS");

        return res.json(result.data);

    } catch (error) {
        next(error);
    }
});

// Category search using MongoDB aggregation.
// Category search using TheMealDB with MongoDB storage and fallback.
router.get("/category", async (req, res, next) => {
    try {
        const category = req.query.name;

        if (!validateQuery(nameSchema, category, res)) return;

        // Fetch the complete category list from TheMealDB.
        const result = await fetchMealDB(
            `filter.php?c=${encodeURIComponent(category)}`
        );

        const meals = result.data.meals || [];

        // Save and enrich recipes in MongoDB.
        if (meals.length > 0) {
            await saveRecipes(meals);
        }

        res.set("X-Database-Query", "TheMealDB-Category");
        res.set("X-Cache", result.fromCache ? "HIT" : "MISS");

        return res.json({
            meals
        });

    } catch (error) {
        try {
            const category = req.query.name;

            const recipes = await Recipe.aggregate([
                {
                    $match: {
                        strCategory: {
                            $regex: `^${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                            $options: "i"
                        }
                    }
                },
                { $limit: 20 },
                { $project: { _id: 0, rawMeal: 1 } }
            ]);

            const meals = recipes
                .map(recipe => recipe.rawMeal)
                .filter(Boolean);

            if (meals.length > 0) {
                res.set("X-Database-Query", "MongoDB-Fallback");
                res.set("X-Cache", "DATABASE");

                return res.json({ meals });
            }

            next(error);

        } catch (databaseError) {
            next(databaseError);
        }
    }
});
// Random recipe.
router.get("/random", async (req, res, next) => {
    try {
        const result = await fetchMealDB("random.php");

        await saveRecipes(result.data.meals);

        res.set("Cache-Control", "no-store");
        res.set("X-Cache", "BYPASS");

        return res.json(result.data);

    } catch (error) {
        next(error);
    }
});

// Recipe details.
router.get("/:id", async (req, res, next) => {
    try {
        const id = req.params.id;

        if (!validateQuery(idSchema, id, res)) return;

        const recipe = await Recipe.findOne({
            idMeal: id
        }).lean();

        if (recipe && recipe.rawMeal) {
            res.set("X-Database-Query", "MongoDB");
            res.set("X-Cache", "DATABASE");

            return res.json({
                meals: [recipe.rawMeal]
            });
        }

        const result = await fetchMealDB(
            `lookup.php?i=${encodeURIComponent(id)}`
        );

        await saveRecipes(result.data.meals);

        res.set("X-Database-Query", "TheMealDB-Fallback");
        res.set("X-Cache", result.fromCache ? "HIT" : "MISS");

        return res.json(result.data);

    } catch (error) {
        next(error);
    }
});

module.exports = router;
