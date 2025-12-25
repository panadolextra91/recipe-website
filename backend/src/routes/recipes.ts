import { Router, Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { PrismaClient, RecipeStatus, RecipeCategory } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';
import { RecipeSearchFilters } from '../types';

const router = Router();
const prisma = new PrismaClient();

// Get all recipes (with filters)
router.get(
  '/',
  [
    query('rating').optional().isInt({ min: 1, max: 5 }),
    query('category').optional().isIn(Object.values(RecipeCategory)),
    query('ingredients').optional().isString(),
    query('status').optional().isIn(Object.values(RecipeStatus)),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { rating, category, ingredients, status } = req.query;
      const filters: any = {};

      // Only show approved recipes to non-admin users
      if (!req.headers.authorization) {
        filters.status = RecipeStatus.APPROVED;
      } else {
        // Admin can see all, but default to approved
        if (status) {
          filters.status = status as RecipeStatus;
        } else {
          filters.status = RecipeStatus.APPROVED;
        }
      }

      if (category) {
        filters.category = category as RecipeCategory;
      }

      let recipes = await prisma.recipe.findMany({
        where: filters,
        include: {
          author: {
            select: {
              id: true,
              username: true,
            },
          },
          ingredients: {
            include: {
              ingredient: true,
            },
          },
          ratings: true,
          _count: {
            select: {
              comments: true,
              ratings: true,
            },
          },
        },
      });

      // Filter by rating
      if (rating) {
        const minRating = parseInt(rating as string);
        recipes = recipes.filter((recipe) => {
          if (recipe.ratings.length === 0) return false;
          const avgRating =
            recipe.ratings.reduce((sum, r) => sum + r.stars, 0) /
            recipe.ratings.length;
          return avgRating >= minRating;
        });
      }

      // Filter by ingredients (80% match)
      if (ingredients) {
        const searchIngredients = (ingredients as string)
          .split(',')
          .map((i) => i.trim().toLowerCase());
        
        recipes = recipes.filter((recipe) => {
          const recipeIngredients = recipe.ingredients.map((ri) =>
            ri.ingredient.name.toLowerCase()
          );
          
          const matches = searchIngredients.filter((searchIng) =>
            recipeIngredients.some((ri) => ri.includes(searchIng))
          );
          
          const matchPercentage = matches.length / searchIngredients.length;
          return matchPercentage >= 0.8;
        });
      }

      // Calculate average ratings
      const recipesWithRatings = recipes.map((recipe) => {
        const avgRating =
          recipe.ratings.length > 0
            ? recipe.ratings.reduce((sum, r) => sum + r.stars, 0) /
              recipe.ratings.length
            : 0;

        return {
          ...recipe,
          averageRating: avgRating,
          totalRatings: recipe.ratings.length,
          totalComments: recipe._count.comments,
        };
      });

      res.json(recipesWithRatings);
    } catch (error) {
      console.error('Get recipes error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get recipe by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const recipe = await prisma.recipe.findUnique({
      where: { id: req.params.id },
      include: {
        author: {
          select: {
            id: true,
            username: true,
          },
        },
        ingredients: {
          include: {
            ingredient: true,
          },
        },
        comments: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        ratings: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
      },
    });

    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }

    // Check if user can view (must be approved or user is admin/author)
    const token = req.headers.authorization?.split(' ')[1];
    let canView = recipe.status === RecipeStatus.APPROVED;

    if (token) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET!);
        canView =
          recipe.status === RecipeStatus.APPROVED ||
          decoded.role === 'ADMIN' ||
          decoded.userId === recipe.authorId;
      } catch (e) {
        // Invalid token, use default
      }
    }

    if (!canView) {
      return res.status(403).json({ error: 'Recipe not available' });
    }

    const avgRating =
      recipe.ratings.length > 0
        ? recipe.ratings.reduce((sum, r) => sum + r.stars, 0) /
          recipe.ratings.length
        : 0;

    res.json({
      ...recipe,
      averageRating: avgRating,
      totalRatings: recipe.ratings.length,
    });
  } catch (error) {
    console.error('Get recipe error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create recipe
router.post(
  '/',
  authenticate,
  [
    body('title').trim().notEmpty(),
    body('description').trim().notEmpty(),
    body('instructions').trim().notEmpty(),
    body('prepTime').isInt({ min: 0 }),
    body('cookTime').isInt({ min: 0 }),
    body('servings').isInt({ min: 1 }),
    body('category').isIn(Object.values(RecipeCategory)),
    body('ingredients').isArray(),
    body('ingredients.*.name').trim().notEmpty(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      if (user.bannedFromPosting) {
        return res.status(403).json({ error: 'You are banned from posting' });
      }

      const {
        title,
        description,
        instructions,
        prepTime,
        cookTime,
        servings,
        category,
        ingredients,
        imageUrl,
      } = req.body;

      // Create or find ingredients
      const ingredientData = await Promise.all(
        ingredients.map(async (ing: { name: string; quantity?: string }) => {
          const ingredient = await prisma.ingredient.upsert({
            where: { name: ing.name.trim() },
            update: {},
            create: { name: ing.name.trim() },
          });

          return {
            ingredientId: ingredient.id,
            quantity: ing.quantity || null,
          };
        })
      );

      // Create recipe
      const recipe = await prisma.recipe.create({
        data: {
          title,
          description,
          instructions,
          prepTime: parseInt(prepTime),
          cookTime: parseInt(cookTime),
          servings: parseInt(servings),
          category: category as RecipeCategory,
          imageUrl: imageUrl || null,
          authorId: req.user!.userId,
          status: RecipeStatus.PENDING,
          ingredients: {
            create: ingredientData,
          },
        },
        include: {
          author: {
            select: {
              id: true,
              username: true,
            },
          },
          ingredients: {
            include: {
              ingredient: true,
            },
          },
        },
      });

      res.status(201).json(recipe);
    } catch (error) {
      console.error('Create recipe error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Update recipe (only author or admin)
router.put(
  '/:id',
  authenticate,
  [
    body('title').optional().trim().notEmpty(),
    body('description').optional().trim().notEmpty(),
    body('instructions').optional().trim().notEmpty(),
    body('prepTime').optional().isInt({ min: 0 }),
    body('cookTime').optional().isInt({ min: 0 }),
    body('servings').optional().isInt({ min: 1 }),
    body('category').optional().isIn(Object.values(RecipeCategory)),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const recipe = await prisma.recipe.findUnique({
        where: { id: req.params.id },
      });

      if (!recipe) {
        return res.status(404).json({ error: 'Recipe not found' });
      }

      // Check permissions
      if (
        recipe.authorId !== req.user!.userId &&
        req.user!.role !== 'ADMIN'
      ) {
        return res.status(403).json({ error: 'Permission denied' });
      }

      const updateData: any = {};
      if (req.body.title) updateData.title = req.body.title;
      if (req.body.description) updateData.description = req.body.description;
      if (req.body.instructions) updateData.instructions = req.body.instructions;
      if (req.body.prepTime) updateData.prepTime = parseInt(req.body.prepTime);
      if (req.body.cookTime) updateData.cookTime = parseInt(req.body.cookTime);
      if (req.body.servings) updateData.servings = parseInt(req.body.servings);
      if (req.body.category) updateData.category = req.body.category;
      if (req.body.imageUrl !== undefined) updateData.imageUrl = req.body.imageUrl;

      const updated = await prisma.recipe.update({
        where: { id: req.params.id },
        data: updateData,
        include: {
          author: {
            select: {
              id: true,
              username: true,
            },
          },
          ingredients: {
            include: {
              ingredient: true,
            },
          },
        },
      });

      res.json(updated);
    } catch (error) {
      console.error('Update recipe error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Delete recipe (only author or admin)
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const recipe = await prisma.recipe.findUnique({
      where: { id: req.params.id },
    });

    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }

    // Check permissions
    if (recipe.authorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Permission denied' });
    }

    await prisma.recipe.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Recipe deleted successfully' });
  } catch (error) {
    console.error('Delete recipe error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

