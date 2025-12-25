export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

export enum RecipeStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  DENIED = 'DENIED',
}

export enum RecipeCategory {
  KETO = 'KETO',
  VEGAN = 'VEGAN',
  VEGETARIAN = 'VEGETARIAN',
  GLUTEN_FREE = 'GLUTEN_FREE',
  DAIRY_FREE = 'DAIRY_FREE',
  LOW_CARB = 'LOW_CARB',
  HIGH_PROTEIN = 'HIGH_PROTEIN',
  PALEO = 'PALEO',
  MEDITERRANEAN = 'MEDITERRANEAN',
  ASIAN = 'ASIAN',
  MEXICAN = 'MEXICAN',
  ITALIAN = 'ITALIAN',
  DESSERT = 'DESSERT',
  BREAKFAST = 'BREAKFAST',
  LUNCH = 'LUNCH',
  DINNER = 'DINNER',
  SNACK = 'SNACK',
  OTHER = 'OTHER',
}

export interface User {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  bannedFromPosting?: boolean;
  bannedFromComment?: boolean;
  createdAt?: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  instructions: string;
  prepTime: number;
  cookTime: number;
  servings: number;
  category: RecipeCategory;
  status: RecipeStatus;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    username: string;
  };
  ingredients: Array<{
    id: string;
    quantity?: string;
    ingredient: {
      id: string;
      name: string;
    };
  }>;
  comments?: Comment[];
  ratings?: Rating[];
  averageRating?: number;
  totalRatings?: number;
  totalComments?: number;
}

export interface Comment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    username: string;
  };
  recipeId?: string;
  recipe?: {
    id: string;
    title: string;
  };
}

export interface Rating {
  id: string;
  stars: number;
  createdAt: string;
  user: {
    id: string;
    username: string;
  };
}

export interface HealthProfile {
  id: string;
  heartRate?: number;
  bloodSugarLevel?: number;
  diseases: string[];
  allergies: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RecipeWithReason extends Recipe {
  reason?: string;
}

export interface RecipeSuggestion {
  recommended: RecipeWithReason[];
  notRecommended: RecipeWithReason[];
}

