const fs = require('fs');
const path = require('path');

const testDirectory = __dirname;

for (const fileName of fs.readdirSync(testDirectory)) {
  if (fileName === 'run-tests.js' || !fileName.endsWith('.test.js')) {
    continue;
  }

  require(path.join(testDirectory, fileName));
}
