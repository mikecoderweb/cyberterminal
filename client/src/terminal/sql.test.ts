import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readDb, sqlFolder, table } from './sql';
import { createShell, execute } from './shell';

const db = { tables: {
  users: table(['id', 'name', 'city', 'age'], [[1, 'Ali', 'Tashkent', 25], [2, 'Vali', 'Samarkand', 31], [3, 'Dilnoza', 'Tashkent', 22], [4, 'Zara', null, 40]]),
  orders: table(['id', 'user_id', 'total'], [[1, 1, 100], [2, 1, 50], [3, 3, 70]]),
} };
const sh = () => createShell(sqlFolder({ 'shop.db': db }), 'sql');
const q = (s: ReturnType<typeof sh>, text: string) => execute(s, `sqlite3 -header -column shop.db "${text}"`).output;

test('select, where, order, limit, like, in, null', () => {
  const s = sh();
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT name FROM users WHERE city = \'Tashkent\' ORDER BY age DESC;"').output, 'Ali\nDilnoza');
  assert.equal(execute(s, 'sqlite3 shop.db "select name from users order by age desc limit 2"').output, 'Zara\nVali');
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT name FROM users WHERE name LIKE \'%li\'"').output, 'Ali\nVali');
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT name FROM users WHERE city IS NULL"').output, 'Zara');
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT name FROM users WHERE age BETWEEN 22 AND 25 AND city IN (\'Tashkent\')"').output, 'Ali\nDilnoza');
  assert.match(q(s, 'SELECT name, age FROM users LIMIT 1'), /^name\s+age\n-+\s+-+\nAli\s+25$/);
});

test('aggregates, group by, join, distinct', () => {
  const s = sh();
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT COUNT(*) FROM users"').output, '4');
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT SUM(total), AVG(total), MAX(total) FROM orders"').output, '220|73.3333333333333|100'.replace('73.3333333333333', String(220 / 3)));
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT AVG(age) FROM users WHERE age < 26"').output, '23.5');
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT city, COUNT(*) FROM users GROUP BY city ORDER BY city"').output, '|1\nSamarkand|1\nTashkent|2');
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT DISTINCT city FROM users WHERE city IS NOT NULL ORDER BY city"').output, 'Samarkand\nTashkent');
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT users.name, SUM(orders.total) AS spent FROM users JOIN orders ON users.id = orders.user_id GROUP BY users.name ORDER BY spent DESC"').output, 'Ali|150\nDilnoza|70');
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT u.name FROM users u LEFT JOIN orders o ON u.id = o.user_id WHERE o.id IS NULL ORDER BY u.name"').output, 'Vali\nZara');
  assert.equal(execute(s, 'sqlite3 shop.db "SELECT city, COUNT(*) AS n FROM users GROUP BY city HAVING n > 1"').output, 'Tashkent|2');
});

test('insert, update, delete, create persist in the file', () => {
  const s = sh();
  execute(s, 'sqlite3 shop.db "INSERT INTO users VALUES (5, \'Bek\', \'Bukhara\', 19)"');
  execute(s, 'sqlite3 shop.db "UPDATE users SET age = age + 1 WHERE name = \'Bek\'"');
  execute(s, 'sqlite3 shop.db "DELETE FROM users WHERE age > 35"');
  execute(s, 'sqlite3 shop.db "CREATE TABLE tags (id INTEGER, label TEXT)"');
  const saved = readDb(s, 'shop.db')!;
  assert.deepEqual(saved.tables.users.rows.map((r) => r[1]), ['Ali', 'Vali', 'Dilnoza', 'Bek']);
  assert.equal(saved.tables.users.rows[3][3], 20);
  assert.deepEqual(saved.tables.tags.columns, ['id', 'label']);
  assert.equal(execute(s, 'sqlite3 shop.db ".tables"').output, 'users  orders  tags');
  assert.equal(execute(s, 'sqlite3 shop.db ".schema users"').output, 'CREATE TABLE users(id, name, city, age);');
});

test('errors and interactive session', () => {
  const s = sh();
  assert.match(execute(s, 'sqlite3 shop.db "SELECT * FROM nope"').output, /Error: no such table: nope/);
  assert.match(execute(s, 'sqlite3 shop.db "SELECT nope FROM users"').output, /Error: no such column: nope/);
  assert.match(execute(s, 'sqlite3 shop.db "SELEC * FROM users"').output, /Error: near "SELEC": syntax error/);
  assert.equal(execute(s, 'sqlite3 shop.db').ok, true);
  assert.ok(s.session);
  assert.equal(execute(s, 'SELECT name').output, '');
  assert.equal(execute(s, 'FROM users WHERE id = 2;').output, 'Vali');
  assert.equal(execute(s, '.tables').output, 'users  orders');
  execute(s, '.quit');
  assert.equal(s.session, undefined);
});
