# 🍽️ Smart Recipe Finder

Smart Recipe Finder is a full-stack web application that helps users discover recipes based on recipe names and ingredients. Users can browse recipes by category, view detailed cooking instructions, explore similar recipes, and save their favorite recipes.

The application uses TheMealDB API and MongoDB to provide recipe discovery, storage, and personalized features.

## ✨ Features

- Search recipes by name.
- Search recipes by ingredients.
- Browse recipes by category.
- Get recipe search suggestions.
- View detailed recipe information and cooking instructions.
- Explore similar recipes.
- Register and log in securely.
- Add and remove favorite recipes.
- Store user favorites in MongoDB.
- Cache external API responses for improved performance.
- Handle API errors and rate limits with retry and fallback mechanisms.

## 🛠️ Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript
- Font Awesome
- TheMealDB API

### Backend
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JSON Web Token (JWT)
- bcrypt
- Joi
- NodeCache
- CORS
- Cookie Parser

### Testing and Performance
- Jest
- Supertest
- Autocannon

## 🔐 Security Improvements

- Passwords are hashed using bcrypt before being stored.
- JWT access tokens have expiration times.
- Refresh-token functionality is implemented.
- Joi validation is used for authentication inputs.
- Authentication and authorization protect user-specific resources.
- Centralized Express error handling improves error management.

## ⚙️ Backend Improvements

- NodeCache is used to cache TheMealDB responses.
- HTTP 429 rate-limit responses are handled.
- Retry and exponential backoff mechanisms help manage temporary API failures.
- Cached data can be used as a fallback when the external API is unavailable.
- MongoDB aggregation supports server-side ingredient-based recipe matching.

## 🧪 Testing

The backend uses Jest and Supertest for automated testing.

Latest test results:

| Metric | Result |
|---|---:|
| Test suites passed | 3 |
| Tests passed | 26 |
| Statement coverage | 67.31% |
| Branch coverage | 53.52% |
| Function coverage | 62.06% |
| Line coverage | 67.44% |

Run the tests from the backend directory:

```bash
npm test
```

To generate a coverage report:

```bash
npm test -- --coverage
```

## ⚡ Performance Testing

Autocannon was used to evaluate backend performance.

Recipe search endpoint:

`GET /api/meals/search?q=chicken`

| Metric | Result |
|---|---:|
| Concurrent connections | 10 |
| Test duration | 10 seconds |
| Average latency | 229.91 ms |
| Median latency | 190 ms |
| Maximum latency | 971 ms |
| Average throughput | 43.3 requests/second |
| Total requests | 443 |

These results represent an initial local performance benchmark. Actual performance may vary depending on hardware, network conditions, database state, and caching.

Detailed results are available in `backend/PERFORMANCE_TEST_REPORT.md`.

## 📁 Project Structure

```text
Smart-Recipe-Finder/
│
├── frontend/
│   ├── index.html
│   ├── about.html
│   ├── style.css
│   └── main.js
│
├── backend/
│   ├── server.js
│   ├── app.js
│   ├── db.js
│   ├── package.json
│   ├── package-lock.json
│   │
│   ├── models/
│   │   ├── User.js
│   │   └── Favorite.js
│   │
│   ├── routes/
│   │   └── mealRoutes.js
│   │
│   ├── services/
│   │   └── mealService.js
│   │
│   ├── tests/
│   │   ├── app.test.js
│   │   ├── mealRoutes.test.js
│   │   └── mealService.test.js
│   │
│   └── PERFORMANCE_TEST_REPORT.md
│
├── .gitignore
└── README.md
```

## 🚀 How to Run the Project

### 1. Clone the Repository

```bash
git clone https://github.com/farjanaanika/Smart-Recipe-Finder.git
```

### 2. Open the Project

```bash
cd Smart-Recipe-Finder
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend directory.

Configure the required MongoDB connection string and JWT secrets using the variable names expected by the backend configuration.

Do not upload your `.env` file or expose your secret keys publicly.

### 5. Start the Backend

```bash
npm start
```

The local backend server runs at:

```text
http://localhost:5000
```

### 6. Run the Frontend

Open the `frontend` folder in Visual Studio Code.

Use the Live Server extension to open:

```text
frontend/index.html
```

## ❤️ Favorites

Favorite recipes are stored in MongoDB rather than only in browser local storage.

Each user's favorite recipes are associated with their authenticated user ID, ensuring that users can access their own saved recipes.

## 👩‍💻 Author

**Farjana Jahan Anika**

Computer Science and Engineering Student

## 📄 License

This project was developed for educational purposes.