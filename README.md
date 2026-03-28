# Real-Time Text Editor

A collaborative text editor built with React, Spring Boot, WebSocket/STOMP, and MongoDB. The repository includes the complete frontend and backend implementation for creating documents, joining shared editing sessions, tracking active users, and synchronizing edits in real time.


## Features

- Real-time collaborative editing
- Document create, open, rename, and delete flows
- Active collaborators list with per-user colors
- Remote cursor updates
- Automatic WebSocket reconnect attempts
- MongoDB persistence for documents and edit history
- Basic rich-text support for bold, italic, and underline

## Tech Stack

- Frontend: React, Vite, Axios, SockJS, STOMP, React Quill
- Backend: Spring Boot, Spring WebSocket, Spring Data MongoDB, Maven
- Database: MongoDB

## Project Structure

The repository is organized into two main parts:

- `frontend` contains the React + Vite client
- `backend` contains the Spring Boot API and WebSocket server

## Prerequisites

- Java 21 or newer
- Node.js 18 or newer
- npm
- MongoDB running locally on `localhost:27017`

## How to Run Locally

### 1. Start MongoDB

Make sure MongoDB is running locally before starting the backend.

The project uses this local MongoDB configuration by default:

```properties
spring.data.mongodb.uri=mongodb://localhost:27017/RealtimeTextEditorDB
spring.data.mongodb.database=RealtimeTextEditorDB
```

### 2. Start the Backend

1. Open a terminal in the `backend` folder.
2. Run:

```powershell
.\mvnw.cmd spring-boot:run
```

Backend base URL:

```text
http://localhost:8080
```

REST API base path:

```text
http://localhost:8080/api
```

### 3. Start the Frontend

1. Open a second terminal in the `frontend` folder.
2. Run:

```powershell
npm install
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### 4. Test Collaboration

1. Open the frontend in one browser tab.
2. Join with a username and email.
3. Create or open a document.
4. Open the same document in another tab or browser.
5. Edit from both windows to verify live sync.

Note: if multiple users want to collaborate on the same document in this project, log in with the same email address so they can access the same document list.

## WebSocket Setup Instructions

The backend registers a SockJS WebSocket endpoint with this setup:

- Endpoint: `/ws`
- Client send prefix: `/app`
- Broker topic prefix: `/topic`

That means the frontend connects to:

```text
http://localhost:8080/ws
```

The frontend builds the WebSocket URL dynamically from the current browser hostname:

```javascript
export const wsUrl = `${currentProtocol}://${currentHost}:8080/ws`;
```

The WebSocket client uses:

- `SockJS` for transport
- `stompjs` for messaging

### WebSocket Message Destinations

Client-to-server destinations:

- `/app/doc/{docId}/join`
- `/app/doc/{docId}/edit`
- `/app/doc/{docId}/leave`
- `/app/doc/{docId}/sync`
- `/app/doc/{docId}/cursor`

Server-to-client subscriptions:

- `/topic/doc/{docId}/users`
- `/topic/doc/{docId}/changes`
- `/topic/doc/{docId}/sync`
- `/topic/doc/{docId}/cursor`

### WebSocket Collaboration Flow

1. The frontend loads document data through REST.
2. The client opens a SockJS connection to `/ws`.
3. STOMP subscribes to the document topics.
4. The client sends a join event for the document.
5. The client requests a sync snapshot.
6. Edits and cursor updates are sent over STOMP.
7. The backend applies the update, persists it, and broadcasts the new state.

## Architecture Explanation

### High-Level Architecture

```text
React Frontend
  | \
  |  \ REST for auth/document APIs
  |   \
  |    \ WebSocket/STOMP for live collaboration
  v
Spring Boot Backend
  |
  v
MongoDB
```

### Component Diagram

```text
+------------------------------+
|         React Frontend       |
|------------------------------|
| Views                        |
| UI Components                |
| REST API Helpers             |
| WebSocket/STOMP Client       |
| Editor and Cursor Rendering  |
+---------------+--------------+
                |
                | REST + WebSocket/STOMP
                v
+------------------------------+
|      Spring Boot Backend     |
|------------------------------|
| REST Controllers             |
| WebSocket Controller         |
| Service Layer                |
| CRDT-Style Sync Logic        |
| Active User Tracking         |
| Mongo Repositories           |
+---------------+--------------+
                |
                | MongoDB Operations
                v
+------------------------------+
|           MongoDB            |
|------------------------------|
| Documents Collection         |
| Edit Operations Collection   |
+------------------------------+
```

The application follows a client-server architecture designed for collaborative editing. The React frontend is responsible for the user interface and user interactions. The Spring Boot backend acts as the coordination layer for authentication, document management, WebSocket communication, synchronization logic, and persistence. MongoDB stores the long-term document state and edit history. This separation allows the frontend to stay focused on user experience while the backend remains the single source of truth for shared document content.

### Frontend Responsibilities

- Handles join flow with username, email, and session ID
- Fetches documents through REST APIs
- Connects to the WebSocket endpoint for real-time events
- Sends edit, cursor, join, leave, and sync requests
- Renders document content, active users, and remote cursors

### Frontend Internal Design

The frontend is divided into views, UI components, API helpers, and WebSocket helpers.

- Views handle page-level workflows such as joining the editor, selecting documents, and editing content.
- Reusable components display interface elements such as active collaborators, loading states, and editor-related controls.
- API utilities handle HTTP calls for authentication and document operations.
- The WebSocket service manages the socket connection, STOMP subscriptions, reconnect behavior, and event dispatching.

The frontend also derives backend URLs dynamically from the current browser hostname. This allows the same code to work on localhost and on devices connected through the same network without editing source files each time.

### Frontend View of the System

```text
+---------------------------+
| User opens editor page    |
+-------------+-------------+
              |
              v
+---------------------------+
| Load document by REST     |
+-------------+-------------+
              |
              v
+---------------------------+
| Connect to WebSocket      |
+-------------+-------------+
              |
              v
+---------------------------+
| Subscribe to topics       |
| changes / users / sync    |
| cursor                    |
+-------------+-------------+
              |
              v
+---------------------------+
| Send join + request sync  |
+-------------+-------------+
              |
              v
+---------------------------+
| Start live collaboration  |
+---------------------------+
```

### Backend Responsibilities

- Exposes REST APIs for authentication and document management
- Accepts WebSocket/STOMP messages for collaboration
- Maintains the canonical document state
- Tracks active users per document
- Persists documents and edit operations in MongoDB

### Backend Internal Design

The backend is split into clear layers:

- Controllers receive REST requests and WebSocket messages.
- Services implement business logic such as document creation, document updates, and edit recording.
- Repository classes interact with MongoDB.
- Collaboration logic manages synchronization, active users, document versions, and the ordered character sequence used during editing.

This structure keeps the backend maintainable. Controllers stay thin, services contain application logic, and persistence remains separate from request handling.

### Backend Layer Diagram

```text
+--------------------------------------+
| REST / WebSocket Entry Points        |
|--------------------------------------|
| Auth endpoints                       |
| Document endpoints                   |
| Collaborative socket handlers        |
+------------------+-------------------+
                   |
                   v
+--------------------------------------+
| Service Layer                        |
|--------------------------------------|
| Session handling                     |
| Document operations                  |
| Edit recording                       |
| Sync coordination                    |
+------------------+-------------------+
                   |
                   v
+--------------------------------------+
| Collaboration Core                   |
|--------------------------------------|
| CRDT-style sequence manager          |
| Version tracking                     |
| Active-user maps                     |
+------------------+-------------------+
                   |
                   v
+--------------------------------------+
| Persistence Layer                    |
|--------------------------------------|
| MongoDB document storage             |
| MongoDB edit history storage         |
+--------------------------------------+
```

### WebSocket Message Types

- `JOIN` registers a user in a document room
- `LEAVE` removes a user from the active collaborator list
- `EDIT` sends document changes
- `SYNC` requests or returns the canonical document snapshot
- `CURSOR` shares remote caret position
- `USER_JOINED` and `USER_LEFT` are presence updates broadcast by the server
- `ERROR` is sent when a collaboration operation fails


## REST API 

Authentication:

- `POST /api/auth/join`
- `POST /api/auth/validate`
- `POST /api/auth/leave`
- `GET /api/auth/active-users`

Documents:

- `POST /api/documents/create`
- `GET /api/documents/{documentId}`
- `GET /api/documents/user?email={email}`
- `PUT /api/documents/{documentId}/rename`
- `PUT /api/documents/{documentId}/content`
- `DELETE /api/documents/{documentId}`

## Same-Network / Mobile Testing

To expose the frontend on your local network:

1. Open a terminal in the `frontend` folder.
2. Run:

```powershell
npm run dev -- --host 0.0.0.0
```

Then open:

```text
http://YOUR_LAPTOP_IP:5173
```

The frontend derives both API and WebSocket hostnames from the current browser hostname, so LAN testing works without changing frontend source code.

## Troubleshooting

### Backend does not start

- Verify MongoDB is running.
- Verify port `8080` is available.

### Frontend cannot connect to backend

- Verify the backend is running on `http://localhost:8080`.
- Check the browser console for REST or WebSocket connection errors.

### Live collaboration does not sync

- Make sure both users opened the same document ID.
- Confirm the WebSocket connection is established.
- Retry after restarting backend and frontend if the server was relaunched mid-session.
