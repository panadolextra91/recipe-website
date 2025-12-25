import { Request } from 'express';
import { UserRole, RecipeStatus, RecipeCategory } from '@prisma/client';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export interface RecipeSearchFilters {
  rating?: number;
  category?: RecipeCategory;
  ingredients?: string[];
  status?: RecipeStatus;
}

export interface RecipeSuggestionFilters {
  healthProfile?: {
    diseases?: string[];
    allergies?: string[];
    heartRate?: number;
    bloodSugarLevel?: number;
  };
}

