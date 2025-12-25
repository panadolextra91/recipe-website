# Recipe Website

A full-stack recipe sharing platform with user authentication, recipe management, health-based recommendations, and admin moderation.

## Features

### User Features
- **Recipe Management**: Create, view, edit, and delete your own recipes
- **Search & Filter**: Search recipes by rating (1-5 stars), category, and ingredients (80%+ match)
- **Rating System**: Rate recipes with 1-5 stars
- **Comments**: Leave and manage comments on recipes
- **Health Profile**: Input health metrics (heart rate, blood sugar, diseases, allergies)
- **Personalized Suggestions**: Get recipe recommendations based on your health profile
- **Profile Management**: Update your profile information

### Admin Features
- **Recipe Moderation**: Approve, deny, or delete recipes before they're published
- **User Management**: View all users, delete accounts, ban users from posting or commenting
- **Full Access**: Complete control over all recipes and users

## Tech Stack

### Backend
- **Node.js** + **Express** with **TypeScript**
- **PostgreSQL** database
- **Prisma** ORM
- **Docker** for containerization
- JWT authentication
- bcrypt for password hashing

### Frontend
- **Next.js 14** with **TypeScript**
- **React Query** for data fetching
- **Zustand** for state management
- **Tailwind CSS** for styling
- **Docker** for containerization

## Getting Started

### Prerequisites
- Node.js 20+
- Docker and Docker Compose
- PostgreSQL (or use Docker)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (copy from `.env.example`):
```bash
DATABASE_URL="postgresql://recipe_user:recipe_password@localhost:5432/recipe_db?schema=public"
JWT_SECRET="your-secret-key-change-in-production"
JWT_EXPIRES_IN="7d"
PORT=3001
NODE_ENV=development
```

4. Run database migrations:
```bash
npx prisma migrate dev
```

5. Generate Prisma Client:
```bash
npx prisma generate
```

6. Start the development server:
```bash
npm run dev
```

Or use Docker:
```bash
docker-compose up
```

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file:
```bash
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

4. Start the development server:
```bash
npm run dev
```

Or use Docker:
```bash
docker-compose up
```

## Database Schema

### Models
- **User**: Users with roles (ADMIN, USER) and ban flags
- **Recipe**: Recipes with status (PENDING, APPROVED, DENIED)
- **Ingredient**: Ingredient catalog
- **RecipeIngredient**: Many-to-many relationship
- **Comment**: User comments on recipes
- **Rating**: User ratings (1-5 stars) on recipes
- **HealthProfile**: User health metrics and restrictions

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Recipes
- `GET /api/recipes` - Get all recipes (with filters)
- `GET /api/recipes/:id` - Get recipe by ID
- `POST /api/recipes` - Create recipe (requires auth)
- `PUT /api/recipes/:id` - Update recipe (author or admin)
- `DELETE /api/recipes/:id` - Delete recipe (author or admin)

### Ratings
- `POST /api/ratings` - Rate a recipe
- `GET /api/ratings/recipe/:recipeId` - Get user's rating for a recipe

### Comments
- `POST /api/comments` - Create comment
- `PUT /api/comments/:id` - Update comment (author)
- `DELETE /api/comments/:id` - Delete comment (author or admin)

### Health Profile
- `GET /api/health` - Get health profile
- `PUT /api/health` - Update health profile
- `GET /api/health/suggestions` - Get recipe suggestions based on health

### Admin
- `GET /api/admin/users` - Get all users
- `DELETE /api/admin/users/:id` - Delete user
- `PATCH /api/admin/users/:id/ban-posting` - Ban/unban from posting
- `PATCH /api/admin/users/:id/ban-comment` - Ban/unban from commenting
- `GET /api/admin/recipes/pending` - Get pending recipes
- `PATCH /api/admin/recipes/:id/approve` - Approve recipe
- `PATCH /api/admin/recipes/:id/deny` - Deny recipe
- `DELETE /api/admin/recipes/:id` - Delete recipe

### User
- `GET /api/user/recipes` - Get user's recipes
- `GET /api/user/comments` - Get user's comments
- `PUT /api/user/profile` - Update profile

## Seeding the Database

A seed script is available to populate the database with sample data:

```bash
cd backend
npm run prisma:seed
```

This will create:
- **1 admin user**: username `admin`, password `123`
- **10 regular users**: including username `user`, password `123`, and 9 additional users
- **For each user** (except admin):
  - 1 approved/published recipe
  - 1 pending recipe
  - 1 denied recipe
- **Random ratings** (3-7 per approved recipe) from other users
- **Random comments** (2-5 per approved recipe) from other users

**Note**: The seed script uses `upsert`, so running it multiple times won't create duplicates.

## Creating an Admin User (Manual)

If you need to manually create an admin user, you can:

1. **Using Prisma Studio**:
   ```bash
   cd backend
   npx prisma studio
   ```
   Navigate to the User table and change a user's `role` field from `USER` to `ADMIN`

2. **Using SQL directly**:
   ```sql
   UPDATE users SET role = 'ADMIN' WHERE email = 'your-email@example.com';
   ```

3. **Using Prisma Client** (in a script):
   ```typescript
   await prisma.user.update({
     where: { email: 'your-email@example.com' },
     data: { role: 'ADMIN' }
   });
   ```

## Development

### Backend
- Development server: `npm run dev` (uses tsx for hot reload)
- Build: `npm run build`
- Production: `npm start`
- Test API endpoints: `npm run test:api` (requires server to be running)

### Frontend
- Development server: `npm run dev`
- Build: `npm run build`
- Production: `npm start`

## Testing

### API Endpoint Tests

Test all API endpoints using the admin account:

```bash
cd backend
npm run test:api
```

**Prerequisites:**
- Backend server must be running (`npm run dev`)
- Database must be seeded (`npm run prisma:seed`)

The test script will:
- ✅ Test all authentication endpoints
- ✅ Test all recipe CRUD operations
- ✅ Test rating and comment endpoints
- ✅ Test health profile endpoints
- ✅ Test admin moderation endpoints
- ✅ Test user profile endpoints
- 🧹 Clean up test data after completion

**Test Account:**
- Email: `admin@recipe.com`
- Password: `123`

## Docker

### Quick Start (All Services)

Run all services (postgres, backend, frontend) from the root directory:

```bash
docker-compose up
```

This will start:
- PostgreSQL on port 5432
- Backend API on port 3001
- Frontend on port 3000

### Individual Services

You can also run services individually:

```bash
# Backend (includes PostgreSQL)
cd backend
docker-compose up

# Frontend (requires backend to be running)
cd frontend
docker-compose up
```

## License

MIT

