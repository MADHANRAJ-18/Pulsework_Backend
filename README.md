# PulseWorks AI – Backend

Express.js, MongoDB, and Socket.IO backend for the PulseWorks AI team collaboration and task management platform (ES Modules).

## Tech Stack

- **Runtime & Framework**: Node.js, Express.js (`"type": "module"`)
- **Database**: MongoDB, Mongoose
- **Authentication & RBAC**: `bcryptjs`, `jsonwebtoken` (stored in `HttpOnly` cookies), role-based access control (`Admin`, `Member`)
- **Real-Time**: Socket.IO (JWT-authenticated via cookies)
- **File Uploads**: Multer (5 MB max) + Cloudinary
- **AI Summarization**: Google Gemini API (`@google/genai`)
- **Security & Logging**: Helmet, CORS, `express-rate-limit`, Zod validation, Winston logger

## Folder Structure

```text
backend/
├── src/
│   ├── config/        # MongoDB connection and Cloudinary config
│   ├── controllers/   # Auth, Users, Tasks, Dashboard/Analytics, AI, Notifications, Chat
│   ├── middleware/    # Auth/RBAC, Multer upload, Zod validation, error handler
│   ├── models/        # User, Task, Notification, Message schemas
│   ├── routes/        # Express route definitions
│   ├── sockets/       # Socket.IO connection and messaging handlers
│   ├── utils/         # Winston logger
│   ├── app.js         # Express app setup
│   └── server.js      # HTTP + Socket.IO server startup
├── tests/
│   └── api.test.js    # Jest + Supertest API tests
└── .env.example       # Environment variable template
```

## Setup

1. Install dependencies:
   ```powershell
   npm install
   ```

2. Create `.env` from `.env.example` and configure your values:
   ```env
   PORT=5000
   CLIENT_URL=http://localhost:5173
   MONGODB_URI=mongodb://127.0.0.1:27017/pulseworks-ai
   JWT_SECRET=your-secret-key
   JWT_EXPIRES_IN=7d

   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret

   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.6-flash
   ```

3. Start the server:
   ```powershell
   npm run dev
   ```
   Or for production:
   ```powershell
   npm start
   ```

## Running Tests

```powershell
npm test
```

Runs Jest (`--experimental-vm-modules`) and Supertest against `tests/api.test.js` covering Register, Login, Dashboard, and Analytics APIs.

## API Endpoints

- `GET /api/health` – Health check
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/dashboard`, `GET /api/analytics`
- `GET /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id`
- `GET /api/tasks`, `GET /api/tasks/:id`, `POST /api/tasks`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`, `PATCH /api/tasks/:id/assign`, `POST /api/tasks/:id/attachment`
- `POST /api/ai/summarize/:taskId`
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`
- `GET /api/chat/messages/:userId`
