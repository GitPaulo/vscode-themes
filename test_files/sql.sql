-- Tracks a small inventory.
/* Block comment */
# MySQL comment
CREATE DATABASE inventory;
CREATE SCHEMA IF NOT EXISTS shop AUTHORIZATION admin;
CREATE TYPE level AS ENUM ('low', 'high');

CREATE TABLE IF NOT EXISTS shop.items (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  price       NUMERIC(10, 2) DEFAULT 0.00 CHECK (price >= 0),
  shelf_id    INTEGER REFERENCES shelves (id) ON DELETE CASCADE ON UPDATE SET NULL,
  active      BOOLEAN DEFAULT TRUE,
  notes       TEXT COLLATE "C",
  data        JSONB, code CHAR(3), ratio DOUBLE PRECISION, small SMALLINT, bytes VARBINARY(16), bits BIT(8),
  created_at  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_shelf FOREIGN KEY (shelf_id) REFERENCES shelves (id)
);
CREATE UNIQUE INDEX idx_name ON shop.items USING btree (lower(name) DESC) WHERE active;
CREATE OR REPLACE VIEW cheap AS SELECT * FROM items WHERE price < 10;
ALTER TABLE items ADD COLUMN stock INT, DROP COLUMN notes, RENAME TO products;

-- Literals: every number, string and identifier form.
SELECT 42, -3.14, 6.02e+23, .5, 'it''s', "quoted name", `mysql name`, [server name], N'unicode', E'tab\t', X'FF', B'1010', $$dollar$$,
       NULL, TRUE, FALSE, DATE '2026-01-01', INTERVAL '1 day', :named, @variable, @@global, ?, $1;

INSERT INTO items (name, price) VALUES ('box', 1.5), ('bag', DEFAULT)
  ON CONFLICT (name) DO UPDATE SET price = EXCLUDED.price RETURNING id;
UPDATE items SET price = price * 1.1, name = 'x' || name WHERE id IN (1, 2) AND name LIKE 'b%' ESCAPE '\';
DELETE FROM items USING shelves WHERE NOT active OR price IS NULL;
MERGE INTO items AS t USING updates AS u ON t.id = u.id WHEN MATCHED THEN UPDATE SET price = u.price WHEN NOT MATCHED THEN INSERT (name) VALUES (u.name);

WITH RECURSIVE totals (id, total) AS (
  SELECT id, SUM(price) FROM items GROUP BY id HAVING COUNT(*) > 1
  UNION ALL
  SELECT id + 1, total FROM totals WHERE id < 10
)
SELECT DISTINCT i.name AS label, s.*, COALESCE(i.price, 0) + 1 - 2 * 3 / 4 % 5 AS price,
  CASE WHEN i.price BETWEEN 1 AND 5 THEN 'low' WHEN i.price <> 7 THEN 'mid' ELSE 'high' END,
  CAST(i.price AS INT), i.data ->> 'key', i.price::text, EXTRACT(YEAR FROM i.created_at),
  ROW_NUMBER() OVER (PARTITION BY s.id ORDER BY i.price DESC NULLS LAST ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS position,
  AVG(price) FILTER (WHERE active), CONCAT(UPPER(name), SUBSTRING(name, 1, 3)), NOW(), ROUND(1.5), LAG(price, 1) OVER w
FROM items AS i
  INNER JOIN shelves AS s ON s.id = i.shelf_id
  LEFT OUTER JOIN totals USING (id) RIGHT JOIN a ON TRUE FULL JOIN b ON 1 = 1 CROSS JOIN LATERAL (SELECT 1) AS c NATURAL JOIN d
WHERE EXISTS (SELECT 1 FROM totals) AND i.price > ALL (SELECT 1) AND i.price != ANY (SELECT 2) AND i.price <= 5
WINDOW w AS (ORDER BY id)
ORDER BY price ASC, 2 LIMIT 10 OFFSET 5 FETCH FIRST 5 ROWS ONLY FOR UPDATE;

BEGIN TRANSACTION ISOLATION LEVEL SERIALIZABLE;
SAVEPOINT before; ROLLBACK TO SAVEPOINT before; COMMIT; ROLLBACK;
GRANT SELECT, INSERT ON items TO reader WITH GRANT OPTION; REVOKE ALL PRIVILEGES ON items FROM public;
DROP TABLE items CASCADE;
TRUNCATE TABLE items; DROP TABLE IF EXISTS items; EXPLAIN ANALYZE SELECT 1 EXCEPT SELECT 2 INTERSECT SELECT 3;

CREATE FUNCTION restock(amount INT) RETURNS INT LANGUAGE plpgsql AS $body$
DECLARE total INT := 0;
BEGIN
  IF amount > 0 THEN total := total + amount; ELSE RAISE EXCEPTION 'invalid'; END IF;
  WHILE total < 10 LOOP total := total + 1; END LOOP;
  RETURN total;
END;
$body$;
COMMENT ON TABLE items IS 'Everything in stock';
CREATE TRIGGER changed AFTER INSERT ON items FOR EACH ROW EXECUTE FUNCTION restock();
-- Built-in functions of SQL Server, by family.
SELECT [quoted name], @@VERSION, LEFT_SHIFT(1, 2), BIT_COUNT(5), COLLATIONPROPERTY('C', 'CodePage'), HASHBYTES('SHA2_256', 'x'), CURSOR_STATUS('local', 'c'),
       DATEADD(day, 1, GETDATE()), DATALENGTH('x'), JSON_VALUE(data, '$.key'), ISJSON(data), IIF(1 = 1, 'a', 'b'), CHOOSE(1, 'a'), OBJECT_ID('items'), DB_NAME(),
       SUSER_SNAME(), HAS_PERMS_BY_NAME(NULL, NULL, 'x'), ISNULL(price, 0), NEWID(), TEXTPTR(notes), VECTOR_DISTANCE('cosine', a, b), SQRT(2), LEN('x')
FROM OPENROWSET(BULK 'a.csv', SINGLE_CLOB) AS c, OPENJSON(@json) AS j;
CREATE PROCEDURE clean AS BEGIN SET NOCOUNT ON; DECLARE @count INT = 1; EXEC sp_help; PRINT 'done'; END;
