import { PrismaClient, UserRole, RecipeStatus, RecipeCategory } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Sample recipe data
const sampleRecipes = [
  {
    title: 'Classic Spaghetti Carbonara',
    description: 'A traditional Italian pasta dish with eggs, cheese, pancetta, and black pepper.',
    instructions: '1. Cook pasta al dente\n2. Fry pancetta until crispy\n3. Mix eggs and cheese\n4. Combine everything while pasta is hot\n5. Add black pepper and serve',
    prepTime: 15,
    cookTime: 20,
    servings: 4,
    category: RecipeCategory.ITALIAN,
    ingredients: [
      { name: 'spaghetti', quantity: '400g' },
      { name: 'eggs', quantity: '4 large' },
      { name: 'pancetta', quantity: '200g' },
      { name: 'parmesan cheese', quantity: '100g' },
      { name: 'black pepper', quantity: 'to taste' },
    ],
  },
  {
    title: 'Chicken Teriyaki Bowl',
    description: 'Tender chicken glazed with teriyaki sauce served over steamed rice.',
    instructions: '1. Marinate chicken in teriyaki sauce\n2. Cook chicken in pan until done\n3. Steam rice\n4. Serve chicken over rice\n5. Garnish with sesame seeds',
    prepTime: 20,
    cookTime: 25,
    servings: 2,
    category: RecipeCategory.ASIAN,
    ingredients: [
      { name: 'chicken breast', quantity: '500g' },
      { name: 'teriyaki sauce', quantity: '1/2 cup' },
      { name: 'rice', quantity: '2 cups' },
      { name: 'sesame seeds', quantity: '1 tbsp' },
      { name: 'green onions', quantity: '2 stalks' },
    ],
  },
  {
    title: 'Vegan Chocolate Cake',
    description: 'Rich and moist chocolate cake without any animal products.',
    instructions: '1. Mix dry ingredients\n2. Combine wet ingredients\n3. Mix together until smooth\n4. Bake at 350°F for 30 minutes\n5. Let cool and frost',
    prepTime: 15,
    cookTime: 30,
    servings: 8,
    category: RecipeCategory.VEGAN,
    ingredients: [
      { name: 'flour', quantity: '2 cups' },
      { name: 'cocoa powder', quantity: '1/2 cup' },
      { name: 'sugar', quantity: '1 cup' },
      { name: 'baking soda', quantity: '1 tsp' },
      { name: 'vegetable oil', quantity: '1/2 cup' },
      { name: 'vanilla extract', quantity: '1 tsp' },
    ],
  },
  {
    title: 'Keto Cauliflower Pizza',
    description: 'Low-carb pizza crust made from cauliflower.',
    instructions: '1. Rice the cauliflower\n2. Cook and drain well\n3. Mix with eggs and cheese\n4. Form into pizza shape\n5. Bake, then add toppings and bake again',
    prepTime: 25,
    cookTime: 30,
    servings: 4,
    category: RecipeCategory.KETO,
    ingredients: [
      { name: 'cauliflower', quantity: '1 head' },
      { name: 'mozzarella cheese', quantity: '1 cup' },
      { name: 'eggs', quantity: '2' },
      { name: 'italian seasoning', quantity: '1 tsp' },
    ],
  },
  {
    title: 'Mediterranean Quinoa Salad',
    description: 'Fresh and healthy salad with quinoa, vegetables, and feta cheese.',
    instructions: '1. Cook quinoa and let cool\n2. Dice vegetables\n3. Mix all ingredients\n4. Add olive oil and lemon juice\n5. Season and serve',
    prepTime: 20,
    cookTime: 15,
    servings: 4,
    category: RecipeCategory.MEDITERRANEAN,
    ingredients: [
      { name: 'quinoa', quantity: '1 cup' },
      { name: 'cucumber', quantity: '1 large' },
      { name: 'tomatoes', quantity: '2 medium' },
      { name: 'feta cheese', quantity: '100g' },
      { name: 'olive oil', quantity: '3 tbsp' },
      { name: 'lemon juice', quantity: '2 tbsp' },
    ],
  },
  {
    title: 'Beef Tacos',
    description: 'Classic Mexican tacos with seasoned ground beef.',
    instructions: '1. Brown ground beef\n2. Add taco seasoning\n3. Warm tortillas\n4. Assemble tacos with toppings\n5. Serve immediately',
    prepTime: 15,
    cookTime: 20,
    servings: 4,
    category: RecipeCategory.MEXICAN,
    ingredients: [
      { name: 'ground beef', quantity: '500g' },
      { name: 'taco seasoning', quantity: '1 packet' },
      { name: 'tortillas', quantity: '8' },
      { name: 'lettuce', quantity: '1 cup' },
      { name: 'tomatoes', quantity: '2 medium' },
      { name: 'cheese', quantity: '1 cup' },
    ],
  },
  {
    title: 'Avocado Toast',
    description: 'Simple and healthy breakfast with mashed avocado on toast.',
    instructions: '1. Toast bread\n2. Mash avocado\n3. Spread on toast\n4. Add salt and pepper\n5. Optional: add eggs or tomatoes',
    prepTime: 5,
    cookTime: 5,
    servings: 2,
    category: RecipeCategory.BREAKFAST,
    ingredients: [
      { name: 'bread', quantity: '2 slices' },
      { name: 'avocado', quantity: '1 large' },
      { name: 'salt', quantity: 'to taste' },
      { name: 'black pepper', quantity: 'to taste' },
    ],
  },
  {
    title: 'Grilled Salmon',
    description: 'Perfectly grilled salmon with herbs and lemon.',
    instructions: '1. Season salmon\n2. Preheat grill\n3. Grill 4-5 minutes per side\n4. Squeeze lemon\n5. Serve with vegetables',
    prepTime: 10,
    cookTime: 15,
    servings: 2,
    category: RecipeCategory.DINNER,
    ingredients: [
      { name: 'salmon fillets', quantity: '2 pieces' },
      { name: 'lemon', quantity: '1' },
      { name: 'olive oil', quantity: '2 tbsp' },
      { name: 'dill', quantity: '1 tbsp' },
      { name: 'salt', quantity: 'to taste' },
    ],
  },
];

const sampleComments = [
  'This recipe is amazing! My family loved it.',
  'I made this for dinner last night and it was perfect.',
  'Great recipe, but I added a bit more spice.',
  'This is now my go-to recipe. So easy and delicious!',
  'The instructions were clear and easy to follow.',
  'I substituted a few ingredients and it still turned out great.',
  'My kids actually ate this without complaining!',
  'Perfect for meal prep. Made a big batch and froze some.',
  'This recipe needs more seasoning in my opinion.',
  'I followed it exactly and it was perfect!',
];

async function main() {
  console.log('🌱 Starting database seed...');

  // Hash password
  const hashedPassword = await bcrypt.hash('123', 10);

  // Create admin user
  console.log('Creating admin user...');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@recipe.com' },
    update: {},
    create: {
      email: 'admin@recipe.com',
      username: 'admin',
      password: hashedPassword,
      role: UserRole.ADMIN,
    },
  });
  console.log(`✅ Created admin: ${admin.username}`);

  // Create regular users
  const userCount = 10;
  const users = [admin];
  
  console.log(`Creating ${userCount} regular users...`);
  
  // Create the specific "user" account first
  const regularUser = await prisma.user.upsert({
    where: { email: 'user@recipe.com' },
    update: {},
    create: {
      email: 'user@recipe.com',
      username: 'user',
      password: hashedPassword,
      role: UserRole.USER,
    },
  });
  users.push(regularUser);
  console.log(`✅ Created user: ${regularUser.username}`);

  // Create additional users
  for (let i = 1; i < userCount; i++) {
    const user = await prisma.user.upsert({
      where: { email: `user${i}@recipe.com` },
      update: {},
      create: {
        email: `user${i}@recipe.com`,
        username: `user${i}`,
        password: hashedPassword,
        role: UserRole.USER,
      },
    });
    users.push(user);
    console.log(`✅ Created user: ${user.username}`);
  }

  // Create recipes for each user (except admin)
  console.log('Creating recipes for each user...');
  let recipeIndex = 0;

  for (const user of users) {
    if (user.role === UserRole.ADMIN) continue;

    // Get recipe data (cycle through sample recipes)
    const recipeData = sampleRecipes[recipeIndex % sampleRecipes.length];
    recipeIndex++;

    // Create ingredients first
    const ingredientData = await Promise.all(
      recipeData.ingredients.map(async (ing) => {
        const ingredient = await prisma.ingredient.upsert({
          where: { name: ing.name },
          update: {},
          create: { name: ing.name },
        });
        return {
          ingredientId: ingredient.id,
          quantity: ing.quantity,
        };
      })
    );

    // Create APPROVED recipe
    const approvedRecipe = await prisma.recipe.create({
      data: {
        title: `${recipeData.title} (Approved)`,
        description: recipeData.description,
        instructions: recipeData.instructions,
        prepTime: recipeData.prepTime,
        cookTime: recipeData.cookTime,
        servings: recipeData.servings,
        category: recipeData.category,
        status: RecipeStatus.APPROVED,
        authorId: user.id,
        ingredients: {
          create: ingredientData,
        },
      },
    });
    console.log(`  ✅ Created approved recipe: ${approvedRecipe.title}`);

    // Create PENDING recipe
    const pendingRecipe = await prisma.recipe.create({
      data: {
        title: `${recipeData.title} (Pending)`,
        description: recipeData.description,
        instructions: recipeData.instructions,
        prepTime: recipeData.prepTime,
        cookTime: recipeData.cookTime,
        servings: recipeData.servings,
        category: recipeData.category,
        status: RecipeStatus.PENDING,
        authorId: user.id,
        ingredients: {
          create: ingredientData.map((ing) => ({
            ingredientId: ing.ingredientId,
            quantity: ing.quantity,
          })),
        },
      },
    });
    console.log(`  ✅ Created pending recipe: ${pendingRecipe.title}`);

    // Create DENIED recipe
    const deniedRecipe = await prisma.recipe.create({
      data: {
        title: `${recipeData.title} (Denied)`,
        description: recipeData.description,
        instructions: recipeData.instructions,
        prepTime: recipeData.prepTime,
        cookTime: recipeData.cookTime,
        servings: recipeData.servings,
        category: recipeData.category,
        status: RecipeStatus.DENIED,
        authorId: user.id,
        ingredients: {
          create: ingredientData.map((ing) => ({
            ingredientId: ing.ingredientId,
            quantity: ing.quantity,
          })),
        },
      },
    });
    console.log(`  ✅ Created denied recipe: ${deniedRecipe.title}`);

    // Add random ratings to approved recipe (from other users)
    const otherUsers = users.filter((u) => u.id !== user.id);
    const ratingCount = Math.floor(Math.random() * 5) + 3; // 3-7 ratings
    const selectedUsers = otherUsers
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(ratingCount, otherUsers.length));

    for (const rater of selectedUsers) {
      const stars = Math.floor(Math.random() * 5) + 1; // 1-5 stars
      await prisma.rating.create({
        data: {
          userId: rater.id,
          recipeId: approvedRecipe.id,
          stars,
        },
      });
    }
    console.log(`  ✅ Added ${selectedUsers.length} ratings to approved recipe`);

    // Add comments to approved recipe (from other users)
    const commentCount = Math.floor(Math.random() * 4) + 2; // 2-5 comments
    const commentUsers = otherUsers
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(commentCount, otherUsers.length));

    for (let i = 0; i < commentUsers.length; i++) {
      const commentText = sampleComments[Math.floor(Math.random() * sampleComments.length)];
      await prisma.comment.create({
        data: {
          userId: commentUsers[i].id,
          recipeId: approvedRecipe.id,
          content: commentText,
        },
      });
    }
    console.log(`  ✅ Added ${commentUsers.length} comments to approved recipe`);
  }

  console.log('\n✨ Seed completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`  - Admin users: 1 (admin/123)`);
  console.log(`  - Regular users: ${userCount} (including user/123)`);
  console.log(`  - Total recipes: ${userCount * 3} (${userCount} approved, ${userCount} pending, ${userCount} denied)`);
  console.log(`  - Ratings and comments added to approved recipes`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

