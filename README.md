# HealthTrackr - Personal Health & Fitness Monitoring Platform

**HealthTrackr** is a comprehensive personal wellness dashboard that allows users to track their daily fitness metrics (steps, workouts, calories, water intake, and sleep), set goals, and visualize progress over time.

## 🚀 Features

### Core Functionality
- **User Authentication**: JWT-based authentication with refresh tokens
- **Daily Metrics Tracking**: Log steps, calories, water intake, sleep hours, and workouts
- **Goal Setting**: Set and track daily/weekly/monthly goals
- **Analytics Dashboard**: Visualize trends with interactive charts
- **Smart Insights**: AI-powered health score calculation and personalized recommendations
- **Real-time Notifications**: WebSocket-based real-time goal achievement alerts

### Advanced Features
- **Third-party Integrations**: 
  - Fitbit OAuth integration for automatic data sync
  - Nutritionix API for nutrition information search
- **Admin Panel**: User management and system statistics
- **Weekly Email Summaries**: Automated weekly health reports via email
- **Avatar Upload**: Profile picture management with AWS S3
- **Caching**: Redis-based caching for improved performance

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (jsonwebtoken) + bcrypt
- **Real-time**: Socket.io
- **Caching**: Redis
- **File Storage**: AWS S3
- **Scheduling**: node-cron
- **Validation**: express-validator

### Frontend
- **Framework**: React.js (Vite)
- **State Management**: Redux Toolkit
- **Data Fetching**: React Query (TanStack Query)
- **Charts**: Recharts
- **Styling**: TailwindCSS
- **Real-time**: Socket.io Client
- **Notifications**: react-hot-toast

## 📁 Project Structure

```
healthtrackr/
├── backend/
│   ├── config/
│   │   └── database.js          # MongoDB & Redis configuration
│   ├── jobs/
│   │   └── weeklySummary.js     # Scheduled weekly email job
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   ├── models/
│   │   ├── User.js              # User model
│   │   ├── Metric.js            # Daily metrics model
│   │   └── Goal.js              # Goals model
│   ├── routes/
│   │   ├── auth.js              # Authentication routes
│   │   ├── user.js              # User profile routes
│   │   ├── metrics.js           # Metrics CRUD routes
│   │   ├── goals.js             # Goals CRUD routes
│   │   ├── analytics.js         # Analytics routes
│   │   ├── integrations.js      # Third-party integrations
│   │   └── admin.js             # Admin routes
│   ├── services/
│   │   ├── analyticsService.js  # Analytics calculations
│   │   └── integrationService.js # Fitbit & Nutritionix integration
│   ├── utils/
│   │   ├── jwt.js               # JWT token generation
│   │   └── upload.js            # File upload utilities
│   ├── server.js                # Express server setup
│   ├── package.json
│   └── .env.example
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── Layout.jsx        # Main layout component
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── Metrics.jsx
    │   │   ├── Goals.jsx
    │   │   ├── Analytics.jsx
    │   │   ├── Profile.jsx
    │   │   ├── Integrations.jsx
    │   │   └── AdminPanel.jsx
    │   ├── store/
    │   │   ├── store.js          # Redux store
    │   │   └── slices/
    │   │       └── authSlice.js  # Auth state management
    │   ├── services/
    │   │   └── api.js            # Axios configuration
    │   ├── hooks/
    │   │   └── useSocket.js     # Socket.io hook
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── package.json
    └── vite.config.js
```

## 🚦 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- Redis (optional, for caching)
- AWS S3 account (for avatar uploads)
- API keys for:
  - Nutritionix (optional)
  - Fitbit (optional)

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and fill in your configuration:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/healthtrackr
   JWT_SECRET=your-super-secret-jwt-key
   JWT_REFRESH_SECRET=your-refresh-token-secret
   # ... (see .env.example for all variables)
   ```

4. **Start MongoDB** (if running locally)
   ```bash
   mongod
   ```

5. **Start Redis** (optional, if using caching)
   ```bash
   redis-server
   ```

6. **Run the server**
   ```bash
   # Development mode with nodemon
   npm run dev
   
   # Production mode
   npm start
   ```

The backend API will be available at `http://localhost:5000`

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

The frontend will be available at `http://localhost:5173`

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password/:token` - Reset password
- `GET /api/auth/me` - Get current user (Protected)

### User Management
- `GET /api/user/profile` - Get user profile (Protected)
- `PUT /api/user/update` - Update profile (Protected)
- `POST /api/user/upload-avatar` - Upload avatar (Protected)
- `PUT /api/user/change-password` - Change password (Protected)

### Metrics
- `GET /api/metrics/daily?date=YYYY-MM-DD` - Get daily metrics (Protected)
- `POST /api/metrics` - Create/update daily metrics (Protected)
- `POST /api/metrics/workout` - Add workout (Protected)
- `PUT /api/metrics/:id` - Update metric (Protected)
- `DELETE /api/metrics/:id` - Delete metric (Protected)

### Goals
- `GET /api/goals` - Get all goals (Protected)
- `POST /api/goals` - Create goal (Protected)
- `PUT /api/goals/:id` - Update goal (Protected)
- `GET /api/goals/progress` - Get goal progress (Protected)
- `DELETE /api/goals/:id` - Delete goal (Protected)

### Analytics
- `GET /api/analytics/weekly` - Get weekly trends (Protected)
- `GET /api/analytics/summary` - Get weekly summary with insights (Protected)

### Integrations
- `GET /api/integrations/nutritionix/search?food=apple` - Search nutrition data (Protected)
- `GET /api/integrations/fitbit/connect` - Get Fitbit OAuth URL (Protected)
- `GET /api/integrations/fitbit/callback` - Handle OAuth callback (Protected)
- `POST /api/integrations/fitbit/sync` - Sync Fitbit data (Protected)
- `DELETE /api/integrations/fitbit/disconnect` - Disconnect Fitbit (Protected)

### Admin (Admin only)
- `GET /api/admin/users` - Get all users
- `GET /api/admin/stats` - Get dashboard stats
- `PUT /api/admin/users/:id/role` - Update user role
- `DELETE /api/admin/users/:id` - Delete user

## 🔐 Authentication

All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

Tokens expire after 7 days (configurable). Use the refresh token endpoint to get a new access token.

## 📊 Health Score Algorithm

The health score is calculated using weighted factors:
- **Steps** (25%): Based on 10,000 steps/day target
- **Sleep** (30%): Optimal range 7-9 hours
- **Water** (20%): Based on 2L/day target
- **Calories** (15%): Balance between consumed and burned
- **Workouts** (10%): Based on daily workout count

Final score ranges from 0-100.

## 🔌 Real-time Features

The application uses Socket.io for real-time updates:
- Goal achievement notifications
- Data sync notifications (Fitbit)
- Profile update notifications

## 📧 Email Notifications

Weekly summary emails are automatically sent every Monday at 9 AM via node-cron. Configure SMTP settings in `.env`:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## 🎨 Frontend Features

- **Responsive Design**: Mobile-first approach with TailwindCSS
- **Interactive Charts**: Recharts for data visualization
- **Real-time Updates**: Socket.io integration
- **Optimistic Updates**: React Query for smooth UX
- **Error Handling**: Comprehensive error handling with toast notifications

## 🚀 Deployment

### Backend
1. Set `NODE_ENV=production` in `.env`
2. Update MongoDB URI to production database
3. Configure production Redis instance
4. Set up AWS S3 bucket for file storage
5. Deploy to services like Heroku, Railway, or AWS

### Frontend
1. Build the application:
   ```bash
   npm run build
   ```
2. Deploy the `dist` folder to static hosting (Vercel, Netlify, etc.)
3. Update API base URL in production

## 📝 Environment Variables

See `.env.example` in the backend directory for a complete list of required environment variables.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

This project is open source and available under the MIT License.

## 🐛 Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running
- Check connection string format
- Verify network access if using MongoDB Atlas

### Redis Connection Issues
- Redis is optional; the app works without it but caching will be disabled
- Check Redis server is running if using caching

### File Upload Issues
- Verify AWS credentials are correct
- Check S3 bucket permissions
- Ensure bucket name matches configuration

### Socket.io Connection Issues
- Verify CORS settings in `server.js`
- Check frontend URL matches backend configuration

## 📚 Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [React Documentation](https://react.dev/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Socket.io Documentation](https://socket.io/docs/)
- [Redux Toolkit Documentation](https://redux-toolkit.js.org/)
- [React Query Documentation](https://tanstack.com/query/latest)

---

**Built with ❤️ for better health tracking**

