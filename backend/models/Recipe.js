const mongoose = require("mongoose");

const recipeSchema = new mongoose.Schema({
    idMeal: {
        type: String,
        required: true,
        unique: true
    },
    strMeal: {
        type: String,
        required: true
    },
    strCategory: String,
    strArea: String,
    strInstructions: String,
    ingredients: [{
        type: String,
        lowercase: true,
        trim: true
    }],
    rawMeal: {
        type: mongoose.Schema.Types.Mixed
    }
}, {
    timestamps: true
});

recipeSchema.index({
    strMeal: "text",
    strInstructions: "text"
});

recipeSchema.index({
    strCategory: 1,
    strArea: 1,
    strMeal: 1
});

recipeSchema.index({
    ingredients: 1
});

module.exports = mongoose.model("Recipe", recipeSchema);
