'use strict';

const assert = require('assert');
const { createAppHarness } = require('./app_harness');

module.exports = function runCompareScanUnitTests(it) {
  it('compare_scan: filters increased, decreased, unchanged, changed, and all modes with Old and Gap', () => {
    const app = createAppHarness({
      extraExports: ['renderVariablesTab', 'applyComparisonBaseline']
    });

    const currentVars = [null, 150, 40, 100, 'hero', 0];
    const varsObj = { _data: currentVars };
    const baseVars = [null, 100, 90, 100, 'slime', 0];

    app.sandbox.document.getElementById('vars-nonzero-only').checked = true;
    app.applyComparisonBaseline('Save01.rmmzsave', baseVars, [], currentVars, 'changed');

    // increased -> only #1 (100 -> 150, Gap: +50)
    app.sandbox.document.getElementById('vars-compare-mode').value = 'increased';
    app.renderVariablesTab(varsObj);
    assert.strictEqual(app.elementsById['badge-var-count'].textContent, 1);
    let html = app.elementsById['variables-cards-container'].children[0].innerHTML;
    assert.ok(html.includes('Old: 100'));
    assert.ok(html.includes('Gap: +50'));

    // decreased -> only #2 (90 -> 40, Gap: -50)
    app.sandbox.document.getElementById('vars-compare-mode').value = 'decreased';
    app.renderVariablesTab(varsObj);
    assert.strictEqual(app.elementsById['badge-var-count'].textContent, 1);
    html = app.elementsById['variables-cards-container'].children[0].innerHTML;
    assert.ok(html.includes('Old: 90'));
    assert.ok(html.includes('Gap: -50'));

    // unchanged -> #3 (100 === 100, Gap: 0) and #5 (0 === 0, Gap: 0)
    app.sandbox.document.getElementById('vars-compare-mode').value = 'unchanged';
    app.renderVariablesTab(varsObj);
    assert.strictEqual(app.elementsById['badge-var-count'].textContent, 2);

    // changed -> #1, #2, #4
    app.sandbox.document.getElementById('vars-compare-mode').value = 'changed';
    app.renderVariablesTab(varsObj);
    assert.strictEqual(app.elementsById['badge-var-count'].textContent, 3);

    // all -> #1..#5 (5 variables)
    app.sandbox.document.getElementById('vars-compare-mode').value = 'all';
    app.renderVariablesTab(varsObj);
    assert.strictEqual(app.elementsById['badge-var-count'].textContent, 5);
  });

  it('compare_scan: multi-round narrowing intersects matched variable IDs across consecutive comparisons', () => {
    const app = createAppHarness({
      extraExports: ['renderVariablesTab', 'applyComparisonBaseline']
    });

    const currentVars = [null, 200, 150, 50];
    const varsObj = { _data: currentVars };
    app.sandbox.document.getElementById('vars-compare-mode').value = 'increased';

    // Round 1 against Save01: #1 (100->200), #2 (100->150) increased; #3 (100->50) decreased
    const r1 = app.applyComparisonBaseline('Save01.rmmzsave', [null, 100, 100, 100], [], currentVars, 'increased');
    app.renderVariablesTab(varsObj);
    assert.strictEqual(app.elementsById['badge-var-count'].textContent, 2);
    assert.strictEqual(r1.round, 1);

    // Round 2 against Save02 with mode 'decreased': #1 (250->200) decreased, #2 (120->150) increased, #3 (80->50) decreased
    // Intersecting Round 1 {#1, #2} with Round 2 {#1, #3} => only #1 remains
    app.sandbox.document.getElementById('vars-compare-mode').value = 'decreased';
    const r2 = app.applyComparisonBaseline('Save02.rmmzsave', [null, 250, 120, 80], [], currentVars, 'decreased');
    app.renderVariablesTab(varsObj);
    assert.strictEqual(app.elementsById['badge-var-count'].textContent, 1);
    assert.strictEqual(r2.round, 2);
    const html = app.elementsById['variables-cards-container'].children[0].innerHTML;
    assert.ok(html.includes('#1'));
    assert.ok(html.includes('Old: 250'));
    assert.ok(html.includes('Gap: -50'));
  });
};
