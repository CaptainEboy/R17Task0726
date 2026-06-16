const fs = require('fs');
const path = require('path');
const { createHandler } = require('@app-core/server');

// Absolute path to the OpenAPI document served as raw JSON for Swagger UI.
const OPENAPI_PATH = path.join(__dirname, '../../docs/swagger/openapi.json');

module.exports = createHandler({
  path: '/docs/swagger.json',
  method: 'get',
  middlewares: [],
  async handler() {
    const openApiSpec = JSON.parse(fs.readFileSync(OPENAPI_PATH, 'utf-8'));

    return {
      status: 200,
      raw: true,
      data: openApiSpec,
    };
  },
});
