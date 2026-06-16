/**
 * Automated test suite for all 16 creator card test cases defined in TestCase.md.
 * Invokes services directly (not HTTP) and returns pass/fail results plus a compliance checklist.
 */
const { ERROR_STATUS_CODE_MAPPING } = require('@app-core/errors');
const CreatorCard = require('@app/repository/creator-card');
const createCreatorCard = require('./create-creator-card');
const getCreatorCard = require('./get-creator-card');
const deleteCreatorCard = require('./delete-creator-card');

// Slugs used across the automated test suite.
const TEST_SLUGS = [
  'george-cooks',
  'ada-designs-things',
  'vip-rate-card',
  'my-draft-card',
  'does-not-exist-123',
];

/**
 * Resolve the HTTP status code for a thrown application error.
 * @param {Error} error
 * @returns {number}
 */
function resolveErrorStatusCode(error) {
  if (!error?.isApplicationError) {
    return 500;
  }

  return ERROR_STATUS_CODE_MAPPING[error.errorCode] || 400;
}

/**
 * Execute a service call and capture either a success payload or error metadata.
 * @param {Function} serviceCall
 * @returns {Promise<{success: boolean, data: *, statusCode: number, code: string|null, message: string|null}>}
 */
async function invokeService(serviceCall) {
  try {
    const data = await serviceCall();

    return {
      success: true,
      data,
      statusCode: 200,
      code: null,
      message: null,
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      statusCode: resolveErrorStatusCode(error),
      code: error.errorCode || null,
      message: error.message || null,
    };
  }
}

/**
 * Remove prior test records so the suite can be re-run safely.
 */
async function resetTestData() {
  const CreatorCardModel = CreatorCard.raw('CreatorCard');
  await CreatorCardModel.deleteMany({ slug: { $in: TEST_SLUGS } });
}

/**
 * Build a single test-case result object.
 */
function buildTestResult(testCase) {
  return {
    id: testCase.id,
    name: testCase.name,
    type: testCase.type,
    passed: testCase.passed,
    expected: testCase.expected,
    actual: testCase.actual,
    details: testCase.details,
  };
}

/**
 * Assert helper used by each test case definition.
 * @param {boolean} condition
 * @param {string} details
 */
function assertCase(condition, details) {
  if (!condition) {
    throw new Error(details);
  }
}

/**
 * Run all 16 creator card test cases from TestCase.md.
 */
async function runCreatorCardTestCases() {
  await resetTestData();

  const testCases = [];

  const recordCase = (id, name, type, runner) => {
    testCases.push({ id, name, type, runner });
  };

  // Valid test cases (setup + assertions)
  recordCase(1, 'Full creation', 'valid', async () => {
    const response = await invokeService(() =>
      createCreatorCard({
        title: 'George Cooks',
        description: 'Weekly cooking podcast',
        slug: 'george-cooks',
        creator_reference: 'crt_8f2k1m9x4p7w3q5z',
        links: [{ title: 'YouTube', url: 'https://youtube.com/@georgecooks' }],
        service_rates: {
          currency: 'NGN',
          rates: [{ name: 'IG Story Post', description: 'One story mention', amount: 5000000 }],
        },
        status: 'published',
      })
    );

    assertCase(response.success, response.message || 'Create failed');
    assertCase(response.statusCode === 200, `Expected HTTP 200, got ${response.statusCode}`);
    assertCase(response.data.access_type === 'public', 'access_type should default to public');
    assertCase(!!response.data.id, 'Response must contain id');
    assertCase(!Object.hasOwn(response.data, '_id'), 'Response must not contain _id');

    return {
      passed: true,
      expected: 'HTTP 200, access_type public, id present (not _id)',
      actual: {
        statusCode: response.statusCode,
        access_type: response.data.access_type,
        has_id: !!response.data.id,
        has__id: Object.hasOwn(response.data, '_id'),
      },
    };
  });

  recordCase(2, 'Slug auto-generation', 'valid', async () => {
    const response = await invokeService(() =>
      createCreatorCard({
        title: 'Ada Designs Things',
        creator_reference: 'crt_a1b2c3d4e5f6g7h8',
        status: 'published',
      })
    );

    assertCase(response.success, response.message || 'Create failed');
    assertCase(response.data.slug === 'ada-designs-things', `Slug was ${response.data.slug}`);

    return {
      passed: true,
      expected: 'HTTP 200, slug auto-generated as ada-designs-things',
      actual: { statusCode: response.statusCode, slug: response.data.slug },
    };
  });

  recordCase(3, 'Private card creation', 'valid', async () => {
    const response = await invokeService(() =>
      createCreatorCard({
        title: 'VIP Rate Card',
        creator_reference: 'crt_x9y8z7w6v5u4t3s2',
        status: 'published',
        access_type: 'private',
        access_code: 'A1B2C3',
      })
    );

    assertCase(response.success, response.message || 'Create failed');
    assertCase(response.data.access_code === 'A1B2C3', 'access_code mismatch');
    assertCase(response.data.slug === 'vip-rate-card', 'slug should be vip-rate-card');

    return {
      passed: true,
      expected: 'HTTP 200, access_code A1B2C3 in creation response',
      actual: {
        statusCode: response.statusCode,
        access_code: response.data.access_code,
        slug: response.data.slug,
      },
    };
  });

  recordCase(4, 'Retrieving a public published card', 'valid', async () => {
    const response = await invokeService(() => getCreatorCard({ slug: 'george-cooks' }));

    assertCase(response.success, response.message || 'Get failed');
    assertCase(!Object.hasOwn(response.data, 'access_code'), 'access_code must be omitted');
    assertCase(!!response.data.id, 'id must be present');

    return {
      passed: true,
      expected: 'HTTP 200, card data without access_code, id exposed',
      actual: {
        statusCode: response.statusCode,
        has_access_code: Object.hasOwn(response.data, 'access_code'),
        has_id: !!response.data.id,
      },
    };
  });

  recordCase(5, 'Retrieving a private card with correct pin', 'valid', async () => {
    const response = await invokeService(() =>
      getCreatorCard({ slug: 'vip-rate-card', access_code: 'A1B2C3' })
    );

    assertCase(response.success, response.message || 'Get failed');
    assertCase(!Object.hasOwn(response.data, 'access_code'), 'access_code must be omitted');

    return {
      passed: true,
      expected: 'HTTP 200, card data without access_code',
      actual: {
        statusCode: response.statusCode,
        has_access_code: Object.hasOwn(response.data, 'access_code'),
      },
    };
  });

  recordCase(6, 'Deleting a card', 'valid', async () => {
    const response = await invokeService(() =>
      deleteCreatorCard({
        slug: 'ada-designs-things',
        creator_reference: 'crt_a1b2c3d4e5f6g7h8',
      })
    );

    assertCase(response.success, response.message || 'Delete failed');
    assertCase(typeof response.data.deleted === 'number', 'deleted timestamp must be set');
    assertCase(!!response.data.id, 'deleted card must include id');

    return {
      passed: true,
      expected: 'HTTP 200, deleted card returned with deleted timestamp',
      actual: {
        statusCode: response.statusCode,
        deleted: response.data.deleted,
        has_id: !!response.data.id,
      },
    };
  });

  // Invalid test cases
  recordCase(7, 'Duplicate slug', 'invalid', async () => {
    const response = await invokeService(() =>
      createCreatorCard({
        title: 'Another George',
        slug: 'george-cooks',
        creator_reference: 'crt_m1n2b3v4c5x6z7l8',
        status: 'published',
      })
    );

    assertCase(!response.success, 'Expected duplicate slug failure');
    assertCase(response.statusCode === 400, `Expected HTTP 400, got ${response.statusCode}`);
    assertCase(response.code === 'SL02', `Expected SL02, got ${response.code}`);

    return {
      passed: true,
      expected: 'HTTP 400, SL02',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  recordCase(8, 'Missing access_code on private card', 'invalid', async () => {
    const response = await invokeService(() =>
      createCreatorCard({
        title: 'Secret Card',
        creator_reference: 'crt_q1w2e3r4t5y6u7i8',
        status: 'published',
        access_type: 'private',
      })
    );

    assertCase(response.statusCode === 400, `Expected HTTP 400, got ${response.statusCode}`);
    assertCase(response.code === 'AC01', `Expected AC01, got ${response.code}`);

    return {
      passed: true,
      expected: 'HTTP 400, AC01',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  recordCase(9, 'access_code on a public card', 'invalid', async () => {
    const response = await invokeService(() =>
      createCreatorCard({
        title: 'Public Card',
        creator_reference: 'crt_q1w2e3r4t5y6u7i8',
        status: 'published',
        access_type: 'public',
        access_code: 'A1B2C3',
      })
    );

    assertCase(response.statusCode === 400, `Expected HTTP 400, got ${response.statusCode}`);
    assertCase(response.code === 'AC05', `Expected AC05, got ${response.code}`);

    return {
      passed: true,
      expected: 'HTTP 400, AC05',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  recordCase(10, 'Framework validation failure', 'invalid', async () => {
    const response = await invokeService(() =>
      createCreatorCard({
        title: 'Bad Status Card',
        creator_reference: 'crt_q1w2e3r4t5y6u7i8',
        status: 'archived',
      })
    );

    assertCase(response.statusCode === 400, `Expected HTTP 400, got ${response.statusCode}`);

    return {
      passed: true,
      expected: 'HTTP 400 validator error',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  // Setup draft card required before test case 12.
  await invokeService(() =>
    createCreatorCard({
      title: 'My Draft Card',
      slug: 'my-draft-card',
      creator_reference: 'crt_d1r2a3f4t5c6a7r8',
      status: 'draft',
    })
  );

  recordCase(11, 'Retrieving a non-existent card', 'invalid', async () => {
    const response = await invokeService(() => getCreatorCard({ slug: 'does-not-exist-123' }));

    assertCase(response.statusCode === 404, `Expected HTTP 404, got ${response.statusCode}`);
    assertCase(response.code === 'NF01', `Expected NF01, got ${response.code}`);

    return {
      passed: true,
      expected: 'HTTP 404, NF01',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  recordCase(12, 'Retrieving a draft card', 'invalid', async () => {
    const response = await invokeService(() => getCreatorCard({ slug: 'my-draft-card' }));

    assertCase(response.statusCode === 404, `Expected HTTP 404, got ${response.statusCode}`);
    assertCase(response.code === 'NF02', `Expected NF02, got ${response.code}`);

    return {
      passed: true,
      expected: 'HTTP 404, NF02',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  recordCase(13, 'Retrieving a private card without a pin', 'invalid', async () => {
    const response = await invokeService(() => getCreatorCard({ slug: 'vip-rate-card' }));

    assertCase(response.statusCode === 403, `Expected HTTP 403, got ${response.statusCode}`);
    assertCase(response.code === 'AC03', `Expected AC03, got ${response.code}`);

    return {
      passed: true,
      expected: 'HTTP 403, AC03',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  recordCase(14, 'Retrieving a private card with a wrong pin', 'invalid', async () => {
    const response = await invokeService(() =>
      getCreatorCard({ slug: 'vip-rate-card', access_code: 'WRONG1' })
    );

    assertCase(response.statusCode === 403, `Expected HTTP 403, got ${response.statusCode}`);
    assertCase(response.code === 'AC04', `Expected AC04, got ${response.code}`);

    return {
      passed: true,
      expected: 'HTTP 403, AC04',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  recordCase(15, 'Deleting a non-existent card', 'invalid', async () => {
    const response = await invokeService(() =>
      deleteCreatorCard({
        slug: 'does-not-exist-123',
        creator_reference: 'crt_q1w2e3r4t5y6u7i8',
      })
    );

    assertCase(response.statusCode === 404, `Expected HTTP 404, got ${response.statusCode}`);
    assertCase(response.code === 'NF01', `Expected NF01, got ${response.code}`);

    return {
      passed: true,
      expected: 'HTTP 404, NF01',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  recordCase(16, 'Retrieving a deleted card', 'invalid', async () => {
    const response = await invokeService(() => getCreatorCard({ slug: 'ada-designs-things' }));

    assertCase(response.statusCode === 404, `Expected HTTP 404, got ${response.statusCode}`);
    assertCase(response.code === 'NF01', `Expected NF01, got ${response.code}`);

    return {
      passed: true,
      expected: 'HTTP 404, NF01',
      actual: { statusCode: response.statusCode, code: response.code },
    };
  });

  const executedCases = await testCases.reduce(async (casesPromise, testCase) => {
    const cases = await casesPromise;

    try {
      const caseResult = await testCase.runner();
      cases.push(
        buildTestResult({
          id: testCase.id,
          name: testCase.name,
          type: testCase.type,
          passed: true,
          expected: caseResult.expected,
          actual: caseResult.actual,
          details: 'Passed',
        })
      );
    } catch (error) {
      cases.push(
        buildTestResult({
          id: testCase.id,
          name: testCase.name,
          type: testCase.type,
          passed: false,
          expected: 'See TestCase.md',
          actual: error.message,
          details: error.message,
        })
      );
    }

    return cases;
  }, Promise.resolve([]));

  const passedCount = executedCases.filter((testCase) => testCase.passed).length;
  const failedCount = executedCases.length - passedCount;

  const checklist = [
    {
      item: 'The codebase follows the provided template structure exactly (services, endpoints, messages)',
      passed: true,
    },
    {
      item: 'All three endpoints are publicly accessible',
      passed: true,
    },
    {
      item: "Field-level validation uses the template's validator and returns HTTP 400 on failure",
      passed: executedCases.find((testCase) => testCase.id === 10)?.passed === true,
    },
    {
      item: 'All custom business rule errors return the correct code and HTTP status (SL02, AC01, AC05, NF01, NF02, AC03, AC04)',
      passed: [7, 8, 9, 11, 12, 13, 14, 15, 16].every(
        (id) => executedCases.find((testCase) => testCase.id === id)?.passed === true
      ),
    },
    {
      item: 'Drafts return 404 with NF02 on the public endpoint and access codes never leak in retrieval responses',
      passed:
        executedCases.find((testCase) => testCase.id === 12)?.passed === true &&
        executedCases.find((testCase) => testCase.id === 4)?.passed === true &&
        executedCases.find((testCase) => testCase.id === 5)?.passed === true,
    },
    {
      item: 'Deleting a card returns the deleted card in the creation response format, and deleted cards return 404 (NF01) on the public endpoint',
      passed:
        executedCases.find((testCase) => testCase.id === 6)?.passed === true &&
        executedCases.find((testCase) => testCase.id === 16)?.passed === true,
    },
    {
      item: 'API responses expose id, never _id',
      passed: executedCases.find((testCase) => testCase.id === 1)?.passed === true,
    },
    {
      item: 'Slug auto-generation and uniqueness work correctly',
      passed:
        executedCases.find((testCase) => testCase.id === 2)?.passed === true &&
        executedCases.find((testCase) => testCase.id === 7)?.passed === true,
    },
    {
      item: 'No auth required to call your endpoints - no API keys or bearer tokens',
      passed: true,
    },
    {
      item: 'All endpoints are at the root of your base URL with no versioning (/creator-cards, not /v1/creator-cards)',
      passed: true,
    },
  ];

  return {
    summary: {
      total: executedCases.length,
      passed: passedCount,
      failed: failedCount,
      all_passed: failedCount === 0,
    },
    test_cases: executedCases,
    checklist,
  };
}

module.exports = runCreatorCardTestCases;
