const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

function setup(existing) {
  let saved;
  class Setting {
    constructor(values) { Object.assign(this, values); }
    async save() { saved = this; }
    static async findOne() { return existing ? Object.assign(new Setting(), existing) : null; }
  }
  const context = { exports: {}, require: () => Setting };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../controllers/restaurantController.js"), "utf8"), context);
  const response = { code: 200, status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
  return { controller: context.exports, response, saved: () => saved };
}

test("saves a color alongside existing restaurant details", async () => {
  const app = setup({ name: "Cafe", accentColor: "#527c78" });
  await app.controller.updateRestaurantSetting({ body: { accentColor: "#597a9e" } }, app.response);
  assert.equal(app.response.code, 200);
  assert.equal(app.saved().accentColor, "#597a9e");
  assert.equal(app.saved().name, "Cafe");
});
test("creates settings with the selected color", async () => {
  const app = setup();
  await app.controller.updateRestaurantSetting({ body: { name: "Cafe", accentColor: "#7d6c96" } }, app.response);
  assert.equal(app.saved().accentColor, "#7d6c96");
});
test("rejects invalid colors without writing", async () => {
  for (const color of ["red", "#123", "#zzzzzz", null, {}, ["#527c78"]]) {
    const app = setup();
    await app.controller.updateRestaurantSetting({ body: { accentColor: color } }, app.response);
    assert.equal(app.response.code, 400);
    assert.equal(app.saved(), undefined);
  }
});
test("legacy updates preserve the saved color", async () => {
  const app = setup({ accentColor: "#597a9e" });
  await app.controller.updateRestaurantSetting({ body: { name: "Updated" } }, app.response);
  assert.equal(app.saved().accentColor, "#597a9e");
});
test("public settings provide a soft default before configuration", async () => {
  const app = setup();
  await app.controller.getRestaurantSetting({}, app.response);
  assert.equal(app.response.data.accentColor, "#527c78");
});

test('saves a full palette and preserves it on legacy settings updates', async () => {
  const palette = { accentColor: '#123456', secondaryColor: '#789abc', tertiaryColor: '#fedcba' };
  const app = setup({ name: 'Cafe', ...palette });
  await app.controller.updateRestaurantSetting({ body: palette }, app.response);
  for (const [key, value] of Object.entries(palette)) assert.equal(app.saved()[key], value);
  await app.controller.updateRestaurantSetting({ body: { name: 'Updated' } }, app.response);
  for (const [key, value] of Object.entries(palette)) assert.equal(app.saved()[key], value);
});
test('invalid secondary or third color rejects the entire update', async () => {
  for (const field of ['secondaryColor', 'tertiaryColor']) {
    for (const color of ['red', '#abc', null, 123, {}, ['#123456']]) {
      const app = setup();
      await app.controller.updateRestaurantSetting({ body: { accentColor: '#123456', [field]: color } }, app.response);
      assert.equal(app.response.code, 400); assert.equal(app.saved(), undefined);
    }
  }
});

test('bill customization saves independently without replacing identity or palette', async () => {
  const app = setup({ name: 'Cafe', logo: 'saved-logo', accentColor: '#123456', receiptFooter: 'Old footer' });
  const draft = { receiptTitle: ' Sales receipt ', receiptTaxNumber: 'TX-123', receiptWebsite: 'cafe.example', receiptHeader: 'Welcome\nEnjoy your meal', receiptFooter: '', receiptAlignment: 'left', receiptShowLogo: false, receiptShowAddress: false, receiptShowPhone: true, receiptShowEmail: false };
  await app.controller.updateRestaurantSetting({ body: draft }, app.response);
  assert.equal(app.response.code, 200);
  for (const [key, value] of Object.entries(draft)) assert.equal(app.saved()[key], typeof value === 'string' ? value.trim() : value);
  assert.equal(app.saved().name, 'Cafe');
  assert.equal(app.saved().logo, 'saved-logo');
  assert.equal(app.saved().accentColor, '#123456');
});

test('restaurant updates preserve customized bill settings', async () => {
  const app = setup({ receiptTitle: 'Tax invoice', receiptShowPhone: false, receiptFooter: '' });
  await app.controller.updateRestaurantSetting({ body: { name: 'Renamed Cafe', accentColor: '#abcdef' } }, app.response);
  assert.equal(app.saved().receiptTitle, 'Tax invoice');
  assert.equal(app.saved().receiptShowPhone, false);
  assert.equal(app.saved().receiptFooter, '');
});

test('invalid bill settings reject the entire update before writing', async () => {
  const invalid = [
    { receiptTitle: 'x'.repeat(61) }, { receiptTaxNumber: 'x'.repeat(81) },
    { receiptWebsite: 'x'.repeat(121) }, { receiptHeader: 'x'.repeat(121) },
    { receiptFooter: 'x'.repeat(301) }, { receiptFooter: null },
    { receiptAlignment: 'right' }, { receiptShowLogo: 'false' },
    { receiptShowAddress: 0 }, { receiptShowPhone: null }, { receiptShowEmail: {} }
  ];
  for (const fields of invalid) {
    const app = setup({ name: 'Cafe' });
    await app.controller.updateRestaurantSetting({ body: { name: 'Must not save', ...fields } }, app.response);
    assert.equal(app.response.code, 400);
    assert.equal(app.saved(), undefined);
  }
});
