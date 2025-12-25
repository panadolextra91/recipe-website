import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { PrismaClient, RecipeStatus } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get or create health profile
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    let profile = await prisma.healthProfile.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!profile) {
      profile = await prisma.healthProfile.create({
        data: {
          userId: req.user!.userId,
          diseases: [],
          allergies: [],
        },
      });
    }

    res.json(profile);
  } catch (error) {
    console.error('Get health profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update health profile
router.put(
  '/',
  authenticate,
  [
    body('heartRate').optional().isInt({ min: 0 }),
    body('bloodSugarLevel').optional().isFloat({ min: 0 }),
    body('diseases').optional().isArray(),
    body('allergies').optional().isArray(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { heartRate, bloodSugarLevel, diseases, allergies } = req.body;

      const profile = await prisma.healthProfile.upsert({
        where: { userId: req.user!.userId },
        update: {
          heartRate: heartRate !== undefined ? parseInt(heartRate) : undefined,
          bloodSugarLevel:
            bloodSugarLevel !== undefined ? parseFloat(bloodSugarLevel) : undefined,
          diseases: diseases || [],
          allergies: allergies || [],
        },
        create: {
          userId: req.user!.userId,
          heartRate: heartRate !== undefined ? parseInt(heartRate) : undefined,
          bloodSugarLevel:
            bloodSugarLevel !== undefined ? parseFloat(bloodSugarLevel) : undefined,
          diseases: diseases || [],
          allergies: allergies || [],
        },
      });

      res.json(profile);
    } catch (error) {
      console.error('Update health profile error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get recipe suggestions based on health profile
router.get('/suggestions', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await prisma.healthProfile.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!profile) {
      return res.json({
        recommended: [],
        notRecommended: [],
        message: 'Please update your health profile for personalized suggestions',
      });
    }

    // Get all approved recipes
    const allRecipes = await prisma.recipe.findMany({
      where: { status: RecipeStatus.APPROVED },
      include: {
        ingredients: {
          include: {
            ingredient: true,
          },
        },
        ratings: true,
        author: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });

    const recommended: any[] = [];
    const notRecommended: any[] = [];

    // Common allergens to check
    const commonAllergens = [
      'peanut',
      'tree nut',
      'dairy',
      'milk',
      'egg',
      'soy',
      'wheat',
      'gluten',
      'fish',
      'shellfish',
      'sesame',
    ];

    allRecipes.forEach((recipe) => {
      const recipeIngredients = recipe.ingredients.map((ri) =>
        ri.ingredient.name.toLowerCase()
      );

      // Check for allergies
      const hasAllergen = profile.allergies.some((allergy) =>
        commonAllergens.some((allergen) =>
          recipeIngredients.some((ri) =>
            ri.includes(allergen) && allergy.toLowerCase().includes(allergen)
          )
        )
      );

      if (hasAllergen) {
        notRecommended.push({
          ...recipe,
          reason: 'Contains allergens you are allergic to',
        });
        return;
      }

      // Check for diseases (simplified logic)
      // High blood sugar -> avoid high sugar recipes
      if (profile.bloodSugarLevel && profile.bloodSugarLevel > 140) {
        const highSugarIngredients = ['sugar', 'honey', 'syrup', 'molasses'];
        const hasHighSugar = recipeIngredients.some((ri) =>
          highSugarIngredients.some((hs) => ri.includes(hs))
        );
        if (hasHighSugar) {
          notRecommended.push({
            ...recipe,
            reason: 'High sugar content not suitable for your blood sugar level',
          });
          return;
        }
      }

      // Heart rate / cardiovascular diseases -> recommend heart-healthy recipes
      if (
        profile.diseases.some((d) =>
          d.toLowerCase().includes('heart') || d.toLowerCase().includes('cardiac')
        )
      ) {
        const heartHealthyCategories = [
          'MEDITERRANEAN',
          'LOW_CARB',
          'VEGETARIAN',
          'VEGAN',
        ];
        if (heartHealthyCategories.includes(recipe.category)) {
          recommended.push({
            ...recipe,
            reason: 'Heart-healthy recipe category',
          });
          return;
        }
      }

      // Default: recommend if no issues
      if (!hasAllergen) {
        const avgRating =
          recipe.ratings.length > 0
            ? recipe.ratings.reduce((sum, r) => sum + r.stars, 0) /
              recipe.ratings.length
            : 0;

        recommended.push({
          ...recipe,
          averageRating: avgRating,
          reason: 'Suitable for your health profile',
        });
      }
    });

    // Sort recommended by rating
    recommended.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));

    res.json({
      recommended: recommended.slice(0, 20), // Top 20
      notRecommended: notRecommended.slice(0, 20),
    });
  } catch (error) {
    console.error('Get suggestions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

