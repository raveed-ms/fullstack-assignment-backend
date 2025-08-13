# User Service Express

A modular Express.js implementation of the user service, designed to support multiple modules (CMS users, game players, seasons, etc.).

## Project Structure

```
src/
├── modules/                    # Feature modules
│   ├── users/                 # CMS Users module
│   │   ├── controllers/       # Request handlers
│   │   ├── services/          # Business logic
│   │   ├── repos/            # Data access layer
│   │   ├── validators/       # Request validation
│   │   ├── types/            # TypeScript interfaces
│   │   └── middleware/       # Module-specific middleware
│   ├── players/              # Game Players module (placeholder)
│   └── seasons/              # Seasons module (placeholder)
├── shared/                   # Shared utilities and configurations
│   ├── config/              # Database, auth, etc.
│   ├── constants/           # Application constants
│   ├── db/                  # Database connection
│   ├── middleware/          # Global middleware
│   ├── types/               # Shared TypeScript types
│   └── utils/               # Utility functions
├── routes/                  # Route definitions
└── validators/              # Global validators
```

## Modules

### Users Module
- **Controllers**: `AuthController`, `UsersController`
- **Services**: `AuthorizationService`
- **Repos**: `UserRepo` with Knex implementation
- **Validators**: Registration and login validation
- **Types**: `User`, `UserRegistration`, `LoginData`

### Players Module (Future)
- Game player management
- Player profiles, levels, experience
- Game-specific authentication

### Seasons Module (Future)
- Season management
- Start/end dates, active status
- Season-based data organization

## API Endpoints

### Authentication
- `POST /authentication` - Login
- `GET /authentication` - Get current user

### Users
- `POST /users` - Register new user
- `GET /users` - List users (authenticated)
- `GET /users/:id` - Get specific user (authenticated)
- `PATCH /users/:id` - Update user (role-based authorization)
- `DELETE /users/:id` - Delete user (role-based authorization)

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up environment variables in `.env`:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=nakama_db_users
   DB_USER=raveedullah
   DB_PASSWORD=
   JWT_SECRET=your_jwt_secret
   JWT_EXPIRES_IN=24h
   PORT=3031
   ```

3. Run database migrations:
   ```bash
   npm run migrate
   ```

4. Start development server:
   ```bash
   npm run dev
   ```

## Adding New Modules

1. Create module directory structure:
   ```bash
   mkdir -p src/modules/{moduleName}/{controllers,services,repos,validators,types,middleware}
   ```

2. Create module types in `src/modules/{moduleName}/types/`

3. Implement repository in `src/modules/{moduleName}/repos/`

4. Create controllers in `src/modules/{moduleName}/controllers/`

5. Add validators in `src/modules/{moduleName}/validators/`

6. Register routes in `src/routes/index.ts`

## Development

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run migrate` - Run database migrations 