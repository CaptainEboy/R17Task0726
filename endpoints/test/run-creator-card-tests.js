const { createHandler } = require('@app-core/server');
const runCreatorCardTestCases = require('@app/services/creator-cards/run-test-cases');

module.exports = createHandler({
  path: '/test/creator-cards',
  method: 'post',
  middlewares: [],
  async handler(rc, helpers) {
    const testResults = await runCreatorCardTestCases();

    return {
      status: helpers.http_statuses.HTTP_200_OK,
      message: testResults.summary.all_passed
        ? 'All creator card test cases passed.'
        : 'Some creator card test cases failed.',
      data: testResults,
    };
  },
});
