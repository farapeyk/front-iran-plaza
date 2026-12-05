const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers.cjs');

const { moveArticleTableRowToPosition } = load('src/features/content/lib/article-table.ts');

test('table rows move by numbered position with all cells and contact details', () => {
  const table = {
    headers: ['Name', 'City'],
    rows: [
      { cells: ['First', 'Tehran'], phone: '111' },
      { cells: ['Middle', 'Shiraz'], phone: '222' },
      { cells: ['Last', 'Tabriz'], phone: '333' },
    ],
    showContactColumn: true,
    contactLabel: 'Call',
  };

  const firstToLast = moveArticleTableRowToPosition(table, 0, 3);
  assert.deepEqual(firstToLast.rows, [table.rows[1], table.rows[2], table.rows[0]]);
  assert.deepEqual(moveArticleTableRowToPosition(table, 2, 1).rows, [table.rows[2], table.rows[0], table.rows[1]]);
  assert.deepEqual(firstToLast.headers, table.headers);
  assert.equal(firstToLast.contactLabel, 'Call');
  assert.deepEqual(table.rows.map(row => row.cells[0]), ['First', 'Middle', 'Last']);
  for (const position of [0, 4, 1.5, Number.NaN]) {
    assert.equal(moveArticleTableRowToPosition(table, 0, position), table);
  }
});
