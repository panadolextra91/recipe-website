import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get user's own recipes
router.get('/recipes', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const recipes = await prisma.recipe.findMany({
      where: { authorId: req.user!.userId },
      include: {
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
      orderBy: {
        createdAt: 'desc',
      },
    });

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
    console.error('Get user recipes error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's comments
router.get('/comments', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const comments = await prisma.comment.findMany({
      where: { userId: req.user!.userId },
      include: {
        recipe: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(comments);
  } catch (error) {
    console.error('Get user comments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user profile
router.put(
  '/profile',
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { username } = req.body;

      const updateData: any = {};
      if (username) {
        // Check if username is taken
        const existing = await prisma.user.findUnique({
          where: { username },
        });

        if (existing && existing.id !== req.user!.userId) {
          return res.status(400).json({ error: 'Username already taken' });
        }

        updateData.username = username;
      }

      const updated = await prisma.user.update({
        where: { id: req.user!.userId },
        data: updateData,
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          bannedFromPosting: true,
          bannedFromComment: true,
          createdAt: true,
        },
      });

      res.json(updated);
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;

