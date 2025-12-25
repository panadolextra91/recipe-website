import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { PrismaClient, RecipeStatus } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Create comment
router.post(
  '/',
  authenticate,
  [
    body('recipeId').notEmpty(),
    body('content').trim().notEmpty(),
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

      if (user.bannedFromComment) {
        return res.status(403).json({ error: 'You are banned from commenting' });
      }

      const { recipeId, content } = req.body;

      // Check if recipe exists and is approved
      const recipe = await prisma.recipe.findUnique({
        where: { id: recipeId },
      });

      if (!recipe) {
        return res.status(404).json({ error: 'Recipe not found' });
      }

      if (recipe.status !== RecipeStatus.APPROVED) {
        return res.status(403).json({ error: 'Cannot comment on pending recipes' });
      }

      const comment = await prisma.comment.create({
        data: {
          userId: req.user!.userId,
          recipeId,
          content,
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

      res.status(201).json(comment);
    } catch (error) {
      console.error('Create comment error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Update comment (only author)
router.put(
  '/:id',
  authenticate,
  [body('content').trim().notEmpty()],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const comment = await prisma.comment.findUnique({
        where: { id: req.params.id },
      });

      if (!comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      if (comment.userId !== req.user!.userId) {
        return res.status(403).json({ error: 'Permission denied' });
      }

      const updated = await prisma.comment.update({
        where: { id: req.params.id },
        data: { content: req.body.content },
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      });

      res.json(updated);
    } catch (error) {
      console.error('Update comment error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Delete comment (author or admin)
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const comment = await prisma.comment.findUnique({
      where: { id: req.params.id },
    });

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Permission denied' });
    }

    await prisma.comment.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

