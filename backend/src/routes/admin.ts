import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { PrismaClient, RecipeStatus, UserRole } from '@prisma/client';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get all users
router.get('/users', authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        bannedFromPosting: true,
        bannedFromComment: true,
        createdAt: true,
        _count: {
          select: {
            recipes: true,
            comments: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete user
router.delete('/users/:id', authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role === UserRole.ADMIN) {
      return res.status(403).json({ error: 'Cannot delete admin user' });
    }

    await prisma.user.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Ban user from posting
router.patch(
  '/users/:id/ban-posting',
  authenticate,
  requireAdmin,
  [body('banned').isBoolean()],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const updated = await prisma.user.update({
        where: { id: req.params.id },
        data: { bannedFromPosting: req.body.banned },
        select: {
          id: true,
          email: true,
          username: true,
          bannedFromPosting: true,
          bannedFromComment: true,
        },
      });

      res.json(updated);
    } catch (error) {
      console.error('Ban posting error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Ban user from commenting
router.patch(
  '/users/:id/ban-comment',
  authenticate,
  requireAdmin,
  [body('banned').isBoolean()],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const updated = await prisma.user.update({
        where: { id: req.params.id },
        data: { bannedFromComment: req.body.banned },
        select: {
          id: true,
          email: true,
          username: true,
          bannedFromPosting: true,
          bannedFromComment: true,
        },
      });

      res.json(updated);
    } catch (error) {
      console.error('Ban comment error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get pending recipes
router.get('/recipes/pending', authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const recipes = await prisma.recipe.findMany({
      where: { status: RecipeStatus.PENDING },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
        ingredients: {
          include: {
            ingredient: true,
          },
        },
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

    res.json(recipes);
  } catch (error) {
    console.error('Get pending recipes error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Approve recipe
router.patch(
  '/recipes/:id/approve',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const recipe = await prisma.recipe.findUnique({
        where: { id: req.params.id },
      });

      if (!recipe) {
        return res.status(404).json({ error: 'Recipe not found' });
      }

      const updated = await prisma.recipe.update({
        where: { id: req.params.id },
        data: { status: RecipeStatus.APPROVED },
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
      console.error('Approve recipe error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Deny recipe
router.patch(
  '/recipes/:id/deny',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const recipe = await prisma.recipe.findUnique({
        where: { id: req.params.id },
      });

      if (!recipe) {
        return res.status(404).json({ error: 'Recipe not found' });
      }

      const updated = await prisma.recipe.update({
        where: { id: req.params.id },
        data: { status: RecipeStatus.DENIED },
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
      console.error('Deny recipe error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Delete recipe (admin)
router.delete('/recipes/:id', authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const recipe = await prisma.recipe.findUnique({
      where: { id: req.params.id },
    });

    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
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

