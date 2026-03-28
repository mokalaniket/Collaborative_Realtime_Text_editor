# Real-Time Text Editor Setup Guide

## Prerequisites

- Java 21+
- Node.js 18+ with npm
- MongoDB 6+

Verify your tools:

```bash
java -version
node --version
npm --version
mongosh --version
```

## 1. Configure MongoDB

The backend uses this local database by default:

```properties
spring.data.mongodb.uri=mongodb://localhost:27017/RealtimeTextEditorDB
```

If you want to use MongoDB Atlas, update the backend MongoDB URI with your Atlas connection string.

## 2. Start the Backend

```bash
cd backend
./mvnw spring-boot:run
```

On Windows:

```bash
cd backend
mvnw.cmd spring-boot:run
```

The backend runs on `http://localhost:8080`.

## 3. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

API and WebSocket URLs are generated automatically, so you usually do not need to change them for local development.

## 4. Verify Everything

Check these once both servers are running:

- Open `http://localhost:5173`
- Visit `http://localhost:8080/api/auth/active-users`
- Confirm MongoDB shows no connection errors in the backend terminal
- Open the editor in two browser windows and verify edits sync in real time

## Troubleshooting

- `MongoDB connection timeout`: make sure MongoDB is running and the configured MongoDB URI is correct.
- `Port 8080 already in use`: stop the process using port `8080`, then restart the backend.
- `Port 5173 already in use`: run `npm run dev -- --port 3000`.
- `WebSocket connection failed`: confirm the backend is running on port `8080` and open the browser console for errors.

## Quick Flow

1. Start MongoDB
2. Run the backend from `backend/`
3. Run the frontend from `frontend/`
4. Open `http://localhost:5173`
