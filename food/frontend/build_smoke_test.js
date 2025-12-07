const assert = require("assert");
const fs = require("fs");

const files = fs.readdirSync("food/frontend/dist/assets");
console.log(files);
assert.ok(files.some((f) => /index-[\w-]{8}\.js/.test(f)));
