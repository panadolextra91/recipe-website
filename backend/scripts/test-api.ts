import axios, { AxiosError } from 'axios';
import * as dotenv from 'dotenv';

dotenv.config();

const API_URL = process.env.API_URL || 'http://localhost:3001/api';
const ADMIN_EMAIL = 'admin@recipe.com';
const ADMIN_PASSWORD = '123';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  data?: any;
}

const results: TestResult[] = [];
let authToken: string = '';
let createdRecipeId: string = '';
let createdCommentId: string = '';
let testUserId: string = '';
let testRecipeId: string = '';

// Helper function to make API calls
async function apiCall(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  endpoint: string,
  data?: any,
  token?: string
): Promise<{ status: number; data: any }> {
  try {
    const config: any = {
      method,
      url: `${API_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (data) {
      config.data = data;
    }

    const response = await axios(config);
    return { status: response.status, data: response.data };
  } catch (error) {
    const axiosError = error as AxiosError;
    return {
      status: axiosError.response?.status || 500,
      data: axiosError.response?.data || { error: axiosError.message },
    };
  }
}

// Test function
function test(name: string, testFn: () => Promise<void>) {
  return async () => {
    try {
      await testFn();
      results.push({ name, passed: true });
      console.log(`✅ ${name}`);
    } catch (error: any) {
      results.push({ name, passed: false, error: error.message });
      console.log(`❌ ${name}: ${error.message}`);
    }
  };
}

// Authentication Tests
async function testAuth() {
  console.log('\n🔐 Testing Authentication Endpoints...\n');

  await test('POST /api/auth/login - Admin login', async () => {
    const response = await apiCall('POST', '/auth/login', {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    if (response.status !== 200 || !response.data.token) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    authToken = response.data.token;
    console.log(`   Token: ${authToken.substring(0, 20)}...`);
  })();

  await test('GET /api/auth/me - Get current user', async () => {
    const response = await apiCall('GET', '/auth/me', undefined, authToken);
    if (response.status !== 200 || response.data.role !== 'ADMIN') {
      throw new Error(`Expected admin user, got ${response.status}`);
    }
    console.log(`   User: ${response.data.username} (${response.data.role})`);
  })();
}

// Recipe Tests
async function testRecipes() {
  console.log('\n🍳 Testing Recipe Endpoints...\n');

  await test('GET /api/recipes - Get all recipes', async () => {
    const response = await apiCall('GET', '/recipes');
    if (response.status !== 200 || !Array.isArray(response.data)) {
      throw new Error(`Expected array of recipes, got ${response.status}`);
    }
    console.log(`   Found ${response.data.length} recipes`);
    if (response.data.length > 0) {
      testRecipeId = response.data[0].id;
    }
  })();

  await test('GET /api/recipes - Filter by category', async () => {
    const response = await apiCall('GET', '/recipes?category=ITALIAN');
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Found ${response.data.length} Italian recipes`);
  })();

  await test('GET /api/recipes - Filter by rating', async () => {
    const response = await apiCall('GET', '/recipes?rating=4');
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Found ${response.data.length} recipes with 4+ stars`);
  })();

  await test('GET /api/recipes/:id - Get recipe by ID', async () => {
    if (!testRecipeId) {
      throw new Error('No recipe ID available');
    }
    const response = await apiCall('GET', `/recipes/${testRecipeId}`);
    if (response.status !== 200 || !response.data.id) {
      throw new Error(`Expected recipe, got ${response.status}`);
    }
    console.log(`   Recipe: ${response.data.title}`);
  })();

  await test('POST /api/recipes - Create recipe', async () => {
    const response = await apiCall(
      'POST',
      '/recipes',
      {
        title: 'Test Recipe from API Test',
        description: 'This is a test recipe created by the API test script',
        instructions: '1. Do this\n2. Do that\n3. Enjoy!',
        prepTime: 10,
        cookTime: 20,
        servings: 4,
        category: 'OTHER',
        ingredients: [
          { name: 'test ingredient 1', quantity: '1 cup' },
          { name: 'test ingredient 2', quantity: '2 tbsp' },
        ],
      },
      authToken
    );
    if (response.status !== 201 || !response.data.id) {
      throw new Error(`Expected 201, got ${response.status}: ${JSON.stringify(response.data)}`);
    }
    createdRecipeId = response.data.id;
    console.log(`   Created recipe ID: ${createdRecipeId}`);
  })();

  await test('PUT /api/recipes/:id - Update recipe', async () => {
    if (!createdRecipeId) {
      throw new Error('No recipe ID available');
    }
    const response = await apiCall(
      'PUT',
      `/recipes/${createdRecipeId}`,
      {
        title: 'Updated Test Recipe',
        description: 'Updated description',
      },
      authToken
    );
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Updated recipe: ${response.data.title}`);
  })();
}

// Rating Tests
async function testRatings() {
  console.log('\n⭐ Testing Rating Endpoints...\n');

  await test('POST /api/ratings - Rate a recipe', async () => {
    if (!testRecipeId) {
      throw new Error('No recipe ID available');
    }
    const response = await apiCall(
      'POST',
      '/ratings',
      {
        recipeId: testRecipeId,
        stars: 5,
      },
      authToken
    );
    if (response.status !== 200 && response.status !== 201) {
      throw new Error(`Expected 200/201, got ${response.status}`);
    }
    console.log(`   Rated recipe with ${response.data.stars} stars`);
  })();

  await test('GET /api/ratings/recipe/:recipeId - Get user rating', async () => {
    if (!testRecipeId) {
      throw new Error('No recipe ID available');
    }
    const response = await apiCall(
      'GET',
      `/ratings/recipe/${testRecipeId}`,
      undefined,
      authToken
    );
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    if (response.data) {
      console.log(`   User rating: ${response.data.stars} stars`);
    }
  })();
}

// Comment Tests
async function testComments() {
  console.log('\n💬 Testing Comment Endpoints...\n');

  await test('POST /api/comments - Create comment', async () => {
    if (!testRecipeId) {
      throw new Error('No recipe ID available');
    }
    const response = await apiCall(
      'POST',
      '/comments',
      {
        recipeId: testRecipeId,
        content: 'This is a test comment from the API test script. Great recipe!',
      },
      authToken
    );
    if (response.status !== 201 || !response.data.id) {
      throw new Error(`Expected 201, got ${response.status}`);
    }
    createdCommentId = response.data.id;
    console.log(`   Created comment ID: ${createdCommentId}`);
  })();

  await test('PUT /api/comments/:id - Update comment', async () => {
    if (!createdCommentId) {
      throw new Error('No comment ID available');
    }
    const response = await apiCall(
      'PUT',
      `/comments/${createdCommentId}`,
      {
        content: 'Updated test comment content',
      },
      authToken
    );
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Updated comment`);
  })();

  await test('DELETE /api/comments/:id - Delete comment', async () => {
    if (!createdCommentId) {
      throw new Error('No comment ID available');
    }
    const response = await apiCall('DELETE', `/comments/${createdCommentId}`, undefined, authToken);
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Deleted comment`);
  })();
}

// Health Profile Tests
async function testHealth() {
  console.log('\n🏥 Testing Health Profile Endpoints...\n');

  await test('GET /api/health - Get health profile', async () => {
    const response = await apiCall('GET', '/health', undefined, authToken);
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Health profile retrieved`);
  })();

  await test('PUT /api/health - Update health profile', async () => {
    const response = await apiCall(
      'PUT',
      '/health',
      {
        heartRate: 72,
        bloodSugarLevel: 100,
        diseases: ['diabetes'],
        allergies: ['peanuts', 'dairy'],
      },
      authToken
    );
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Updated health profile`);
  })();

  await test('GET /api/health/suggestions - Get recipe suggestions', async () => {
    const response = await apiCall('GET', '/health/suggestions', undefined, authToken);
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(
      `   Found ${response.data.recommended.length} recommended, ${response.data.notRecommended.length} not recommended`
    );
  })();
}

// Admin Tests
async function testAdmin() {
  console.log('\n👑 Testing Admin Endpoints...\n');

  await test('GET /api/admin/users - Get all users', async () => {
    const response = await apiCall('GET', '/admin/users', undefined, authToken);
    if (response.status !== 200 || !Array.isArray(response.data)) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Found ${response.data.length} users`);
    if (response.data.length > 0) {
      const regularUser = response.data.find((u: any) => u.role === 'USER');
      if (regularUser) {
        testUserId = regularUser.id;
      }
    }
  })();

  await test('GET /api/admin/recipes/pending - Get pending recipes', async () => {
    const response = await apiCall('GET', '/admin/recipes/pending', undefined, authToken);
    if (response.status !== 200 || !Array.isArray(response.data)) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Found ${response.data.length} pending recipes`);
    if (response.data.length > 0) {
      const pendingRecipeId = response.data[0].id;
      // Test approve
      await test('PATCH /api/admin/recipes/:id/approve - Approve recipe', async () => {
        const approveResponse = await apiCall(
          'PATCH',
          `/admin/recipes/${pendingRecipeId}/approve`,
          undefined,
          authToken
        );
        if (approveResponse.status !== 200) {
          throw new Error(`Expected 200, got ${approveResponse.status}`);
        }
        console.log(`   Approved recipe: ${approveResponse.data.title}`);
      })();
    }
  })();

  if (testUserId) {
    await test('PATCH /api/admin/users/:id/ban-posting - Ban user from posting', async () => {
      const response = await apiCall(
        'PATCH',
        `/admin/users/${testUserId}/ban-posting`,
        { banned: true },
        authToken
      );
      if (response.status !== 200) {
        throw new Error(`Expected 200, got ${response.status}`);
      }
      console.log(`   Banned user from posting`);
    })();

    await test('PATCH /api/admin/users/:id/ban-comment - Ban user from commenting', async () => {
      const response = await apiCall(
        'PATCH',
        `/admin/users/${testUserId}/ban-comment`,
        { banned: true },
        authToken
      );
      if (response.status !== 200) {
        throw new Error(`Expected 200, got ${response.status}`);
      }
      console.log(`   Banned user from commenting`);
    })();

    await test('PATCH /api/admin/users/:id/ban-posting - Unban user from posting', async () => {
      const response = await apiCall(
        'PATCH',
        `/admin/users/${testUserId}/ban-posting`,
        { banned: false },
        authToken
      );
      if (response.status !== 200) {
        throw new Error(`Expected 200, got ${response.status}`);
      }
      console.log(`   Unbanned user from posting`);
    })();

    await test('PATCH /api/admin/users/:id/ban-comment - Unban user from commenting', async () => {
      const response = await apiCall(
        'PATCH',
        `/admin/users/${testUserId}/ban-comment`,
        { banned: false },
        authToken
      );
      if (response.status !== 200) {
        throw new Error(`Expected 200, got ${response.status}`);
      }
      console.log(`   Unbanned user from commenting`);
    })();
  }
}

// User Tests
async function testUser() {
  console.log('\n👤 Testing User Endpoints...\n');

  await test('GET /api/user/recipes - Get user recipes', async () => {
    const response = await apiCall('GET', '/user/recipes', undefined, authToken);
    if (response.status !== 200 || !Array.isArray(response.data)) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Found ${response.data.length} user recipes`);
  })();

  await test('GET /api/user/comments - Get user comments', async () => {
    const response = await apiCall('GET', '/user/comments', undefined, authToken);
    if (response.status !== 200 || !Array.isArray(response.data)) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Found ${response.data.length} user comments`);
  })();

  await test('PUT /api/user/profile - Update profile', async () => {
    const response = await apiCall(
      'PUT',
      '/user/profile',
      {
        username: 'admin_updated',
      },
      authToken
    );
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    console.log(`   Updated username to: ${response.data.username}`);
    
    // Change it back
    await apiCall(
      'PUT',
      '/user/profile',
      {
        username: 'admin',
      },
      authToken
    );
  })();
}

// Cleanup
async function cleanup() {
  console.log('\n🧹 Cleaning up test data...\n');

  if (createdRecipeId) {
    try {
      await apiCall('DELETE', `/recipes/${createdRecipeId}`, undefined, authToken);
      console.log(`   Deleted test recipe: ${createdRecipeId}`);
    } catch (error) {
      console.log(`   Failed to delete test recipe: ${error}`);
    }
  }
}

// Main test runner
async function runTests() {
  console.log('🚀 Starting API Endpoint Tests...');
  console.log(`📍 API URL: ${API_URL}\n`);

  try {
    await testAuth();
    await testRecipes();
    await testRatings();
    await testComments();
    await testHealth();
    await testAdmin();
    await testUser();
    await cleanup();

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 Test Summary');
    console.log('='.repeat(60));
    const passed = results.filter((r) => r.passed).length;
    const failed = results.filter((r) => !r.passed).length;
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`📈 Total: ${results.length}`);

    if (failed > 0) {
      console.log('\n❌ Failed Tests:');
      results
        .filter((r) => !r.passed)
        .forEach((r) => {
          console.log(`   - ${r.name}: ${r.error}`);
        });
      process.exit(1);
    } else {
      console.log('\n🎉 All tests passed!');
      process.exit(0);
    }
  } catch (error: any) {
    console.error('\n💥 Fatal error:', error.message);
    process.exit(1);
  }
}

// Run tests
runTests();

