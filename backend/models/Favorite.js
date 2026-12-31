const mongoose = require("mongoose");
const favoriteSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    idMeal: {
        type: String,
        required: true
    },
    strMeal: {
        type: String,
        required: true
    },
    strMealThumb: {
        type: String,
        required: true
    },

    strCategory: {
        type: String
    },
    strArea: {
        type: String
    }
});
// Compound index speeds up each user's favorite lookup and deletion.
favoriteSchema.index({ userId: 1, idMeal: 1 });

module.exports = mongoose.model("Favorite", favoriteSchema);