const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const bcrypt = require("bcrypt");

jest.mock("../models/User");
jest.mock("bcrypt");

describe("Smart Recipe Finder API Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // Test 1: Health check
    test("GET / should return backend running message", async () => {
        const response = await request(app).get("/");

        expect(response.statusCode).toBe(200);
        expect(response.text).toBe(
            "Smart Recipe Finder Backend is running!"
        );
    });

    // Test 2: Invalid route
    test("GET /invalid-route should return 404", async () => {
        const response = await request(app).get("/invalid-route");

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Route not found.");
    });

    // Test 3: Registration validation
    test("POST /api/register should reject invalid user data", async () => {
        const response = await request(app)
            .post("/api/register")
            .send({
                username: "ab",
                email: "invalid-email",
                password: "123"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("Validation failed.");
    });

    // Test 4: Login validation
    test("POST /api/login should reject invalid login data", async () => {
        const response = await request(app)
            .post("/api/login")
            .send({
                email: "wrong-email",
                password: "123"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("Validation failed.");
    });

    // Test 5: Protected favorites route
    test("GET /api/favorites should reject requests without a token", async () => {
        const response = await request(app).get("/api/favorites");

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe(
            "Access denied. Please login first."
        );
    });

    // Test 6: Refresh token validation
    test("POST /api/refresh should reject requests without a refresh token", async () => {
        const response = await request(app).post("/api/refresh");

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe(
            "Refresh token missing or invalid. Please login again."
        );
    });

    // Test 7: Successful registration
    test("POST /api/register should register a new user", async () => {
        User.findOne.mockResolvedValue(null);

        User.mockImplementationOnce(function (userData) {
            return {
                ...userData,
                _id: "test-user-id",
                save: jest.fn().mockResolvedValue({
                    _id: "test-user-id",
                    username: userData.username,
                    email: userData.email
                })
            };
        });

        const response = await request(app)
            .post("/api/register")
            .send({
                username: "testuser",
                email: "test@example.com",
                password: "TestPassword123"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.message).toBe(
            "User registered successfully."
        );
        expect(response.body.user.email).toBe("test@example.com");
    });

    // Test 8: Duplicate user registration
    test("POST /api/register should reject an existing user", async () => {
        User.findOne.mockResolvedValue({
            username: "testuser",
            email: "test@example.com"
        });

        const response = await request(app)
            .post("/api/register")
            .send({
                username: "testuser",
                email: "test@example.com",
                password: "TestPassword123"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Username or email already exists."
        );
    });

    // Test 9: Login with unknown email
    test("POST /api/login should reject an unknown email", async () => {
        User.findOne.mockResolvedValue(null);

        const response = await request(app)
            .post("/api/login")
            .send({
                email: "unknown@example.com",
                password: "TestPassword123"
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe(
            "Invalid email or password."
        );
    });
    // Test 10: Successful login
    test("POST /api/login should login with correct credentials", async () => {
        User.findOne.mockResolvedValue({
            _id: "test-user-id",
            username: "testuser",
            email: "test@example.com",
            password: "hashedPassword"
        });

        bcrypt.compare.mockResolvedValue(true);

        const response = await request(app)
            .post("/api/login")
            .send({
                email: "test@example.com",
                password: "TestPassword123"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.token).toBeDefined();
        expect(response.body.user.email).toBe("test@example.com");
        expect(response.headers["set-cookie"]).toBeDefined();
    });
    // Test 11: Login with incorrect password
    test("POST /api/login should reject an incorrect password", async () => {
        User.findOne.mockResolvedValue({
            _id: "test-user-id",
            username: "testuser",
            email: "test@example.com",
            password: "hashedPassword"
        });

        bcrypt.compare.mockResolvedValue(false);

        const response = await request(app)
            .post("/api/login")
            .send({
                email: "test@example.com",
                password: "WrongPassword123"
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe(
            "Invalid email or password."
        );
    });
    // Test 12: Successful refresh token
    test("POST /api/refresh should generate a new access token", async () => {
        const jwt = require("jsonwebtoken");

        const refreshToken = jwt.sign(
            { id: "test-user-id" },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: "7d" }
        );

        const mockUser = {
            _id: "test-user-id",
            username: "testuser",
            email: "test@example.com"
        };

        User.findById.mockReturnValue({
            select: jest.fn().mockResolvedValue(mockUser)
        });

        const response = await request(app)
            .post("/api/refresh")
            .set("Cookie", [`refreshToken=${refreshToken}`]);

        expect(response.statusCode).toBe(200);
        expect(response.body.token).toBeDefined();
    });
    // Test 13: Invalid refresh token
    test("POST /api/refresh should reject an invalid refresh token", async () => {
        const response = await request(app)
            .post("/api/refresh")
            .set("Cookie", ["refreshToken=invalid-token"]);

        expect(response.statusCode).toBe(403);
        expect(response.body.message).toBe(
            "Invalid or expired refresh token. Please login again."
        );
    });
});