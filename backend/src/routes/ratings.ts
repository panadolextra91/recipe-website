import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { PrismaClient, RecipeStatus } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Rate a recipe
router.post(
  '/',
  authenticate,
  [
    body('recipeId').notEmpty(),
    body('stars').isInt({ min: 1, max: 5 }),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { recipeId, stars } = req.body;

      // Check if recipe exists and is approved
      const recipe = await prisma.recipe.findUnique({
        where: { id: recipeId },
      });

      if (!recipe) {
        return res.status(404).json({ error: 'Recipe not found' });
      }

      if (recipe.status !== RecipeStatus.APPROVED) {
        return res.status(403).json({ error: 'Cannot rate pending recipes' });
      }

      // Upsert rating (update if exists, create if not)
      const rating = await prisma.rating.upsert({
        where: {
          userId_recipeId: {
            userId: req.user!.userId,
            recipeId,
          },
        },
        update: {
          stars: parseInt(stars),
        },
        create: {
          userId: req.user!.userId,
          recipeId,
          stars: parseInt(stars),
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      });

      res.json(rating);
    } catch (error) {
      console.error('Rate recipe error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get user's rating for a recipe
router.get(
  '/recipe/:recipeId',
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const rating = await prisma.rating.findUnique({
        where: {
          userId_recipeId: {
            userId: req.user!.userId,
            recipeId: req.params.recipeId,
          },
        },
      });

      res.json(rating || null);
    } catch (error) {
      console.error('Get rating error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;

