
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const Favorite = require("./models/Favorite");
const User = require("./models/User");
const mealRoutes = require("./routes/mealRoutes");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const Joi = require("joi");
const Recipe = require("./models/Recipe");
const { fetchMealDB } = require("./services/mealService");
const app = express();
const PORT = process.env.PORT || 5000;

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ACCESS_TOKEN_EXPIRY = "15m";

// Authentication validation schemas
const registerSchema = Joi.object({
    username: Joi.string().trim().min(3).max(30).required(),
    email: Joi.string().trim().email().required(),
    password: Joi.string().min(8).max(128).required()
});

const loginSchema = Joi.object({
    email: Joi.string().trim().email().required(),
    password: Joi.string().min(8).max(128).required()
});

const refreshTokenSchema = Joi.string().required();

// Authentication middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access denied. Please login first."
        });
    }

    jwt.verify(token, JWT_SECRET, (error, user) => {
        if (error) {
            return res.status(403).json({
                message: "Invalid or expired token."
            });
        }

        req.user = user;
        next();
    });
}

// General middleware
app.use(cors({
    origin: true,
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Meal routes
app.use("/api/meals", mealRoutes);

// Health check
app.get("/", (req, res) => {
    res.send("Smart Recipe Finder Backend is running!");
});

// Register
app.post("/api/register", async (req, res, next) => {
    const { error, value } = registerSchema.validate(req.body, {
        abortEarly: false
    });

    if (error) {
        return res.status(400).json({
            message: "Validation failed.",
            errors: error.details.map(detail => detail.message)
        });
    }

    try {
        const { username, email, password } = value;

        const existingUser = await User.findOne({
            $or: [
                { username: username },
                { email: email }
            ]
        });

        if (existingUser) {
            return res.status(400).json({
                message: "Username or email already exists."
            });
        }

        const user = new User({
            username,
            email,
            password
        });

        const savedUser = await user.save();

        res.status(201).json({
            message: "User registered successfully.",
            user: {
                id: savedUser._id,
                username: savedUser.username,
                email: savedUser.email
            }
        });
    } catch (error) {
        next(error);
    }
});

// Login
app.post("/api/login", async (req, res, next) => {
    const { error, value } = loginSchema.validate(req.body, {
        abortEarly: false
    });

    if (error) {
        return res.status(400).json({
            message: "Validation failed.",
            errors: error.details.map(detail => detail.message)
        });
    }

    try {
        const { email, password } = value;
        const user = await User.findOne({ email: email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                username: user.username,
                email: user.email
            },
            JWT_SECRET,
            {
                expiresIn: ACCESS_TOKEN_EXPIRY
            }
        );

        const refreshToken = jwt.sign(
            {
                id: user._id
            },
            JWT_REFRESH_SECRET,
            {
                expiresIn: "7d"
            }
        );

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: "/"
        });

        res.json({
            message: "Login successful.",
            token: token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        next(error);
    }
});

// Refresh access token
app.post("/api/refresh", async (req, res, next) => {
    const refreshToken = req.cookies.refreshToken;

    const { error } = refreshTokenSchema.validate(refreshToken);

    if (error) {
        return res.status(401).json({
            message: "Refresh token missing or invalid. Please login again."
        });
    }

    try {
        const decoded = jwt.verify(
            refreshToken,
            JWT_REFRESH_SECRET
        );

        const user = await User.findById(decoded.id).select(
            "_id username email"
        );

        if (!user) {
            res.clearCookie("refreshToken", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
                path: "/"
            });

            return res.status(403).json({
                message: "User not found. Please login again."
            });
        }

        const newAccessToken = jwt.sign(
            {
                id: user._id,
                username: user.username,
                email: user.email
            },
            JWT_SECRET,
            {
                expiresIn: ACCESS_TOKEN_EXPIRY
            }
        );

        return res.json({
            token: newAccessToken
        });
    } catch (error) {
        if (error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError") {

            res.clearCookie("refreshToken", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
                path: "/"
            });

            return res.status(403).json({
                message: "Invalid or expired refresh token. Please login again."
            });
        }

        next(error);
    }
});

// Logout
app.post("/api/logout", (req, res) => {
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/"
    });

    return res.json({
        message: "Logged out successfully."
    });
});

// Add favorite

// Add favorite
app.post("/api/favorites", authenticateToken, async (req, res, next) => {
    try {
        const { idMeal } = req.body;

        if (!idMeal) {
            return res.status(400).json({
                message: "Recipe ID is required."
            });
        }

        // Check whether the recipe is already a favorite.
        const existingFavorite = await Favorite.findOne({
            userId: req.user.id,
            idMeal: String(idMeal)
        });

        if (existingFavorite) {
            return res.status(409).json({
                message: "Recipe is already in your favorites."
            });
        }

        // Get complete recipe details from MongoDB.
        let recipe = await Recipe.findOne({
            idMeal: String(idMeal)
        }).lean();

        let meal = recipe?.rawMeal;

        // If complete details are unavailable, fetch from TheMealDB.
        if (!meal || !meal.strMealThumb) {
            const result = await fetchMealDB(
                `lookup.php?i=${encodeURIComponent(idMeal)}`
            );

            meal = result.data.meals?.[0];
        }

        if (!meal) {
            return res.status(404).json({
                message: "Recipe not found."
            });
        }

        const favorite = new Favorite({
            userId: req.user.id,
            idMeal: String(meal.idMeal),
            strMeal: meal.strMeal,
            strMealThumb: meal.strMealThumb,
            strCategory: meal.strCategory || "",
            strArea: meal.strArea || ""
        });

        const savedFavorite = await favorite.save();

        return res.status(201).json({
            message: "Recipe added to favorites successfully.",
            favorite: savedFavorite
        });

    } catch (error) {
        next(error);
    }
});

// Get favorites
app.get("/api/favorites", authenticateToken, async (req, res, next) => {
    try {
        const favorites = await Favorite.find({
            userId: req.user.id
        });

        res.json(favorites);
    } catch (error) {
        next(error);
    }
});

// Delete favorite
app.delete("/api/favorites/:idMeal", authenticateToken, async (req, res, next) => {
    try {
        const deletedFavorite = await Favorite.findOneAndDelete({
            idMeal: req.params.idMeal,
            userId: req.user.id
        });

        if (!deletedFavorite) {
            return res.status(404).json({
                message: "Favorite recipe not found."
            });
        }

        res.json({
            message: "Favorite recipe deleted successfully."
        });
    } catch (error) {
        next(error);
    }
});

// 404 handler
app.use((req, res, next) => {
    const error = new Error("Route not found.");
    error.status = 404;
    next(error);
});

// Centralized error-handling middleware
app.use((error, req, res, next) => {
    console.error("Server error:", error);

    if (res.headersSent) {
        return next(error);
    }

    const statusCode = error.status || error.statusCode || 500;

    res.status(statusCode).json({
        message: statusCode >= 500
            ? "Internal server error. Please try again later."
            : error.message
    });
});

// Connect to MongoDB and start server
module.exports = app;
