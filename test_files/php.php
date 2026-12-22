<?php
declare(strict_types=1);

namespace App\Inventory;

use App\Contracts\{Sellable, Stock as StockContract};
use function array_map, App\helper;
use const PHP_EOL;

# Hash comment
// Line comment
/* Block comment */

/**
 * Tracks a small inventory, see {@see Item} and {@link https://example.com docs}.
 *
 * @template T of Item
 * @param array<int, string>|null $items The items
 * @return static[]
 * @throws \RuntimeException
 * @property-read int $total
 * @deprecated since 1.0
 */
#[Attribute(Attribute::TARGET_CLASS | Attribute::IS_REPEATABLE)]
final readonly class Priced { public function __construct(public string $value = 'free') {} }

enum Level: string implements \JsonSerializable {
    case Low = 'low';
    case High = 'high';
    const DEFAULT = self::Low;
    public function jsonSerialize(): mixed { return $this->value; }
}

interface HasTotal extends \Countable { public function total(int|float ...$scale): ?int; }
trait Loggable { protected static int $logs = 0; abstract private function log(string $text): void; }

#[Priced('low')]
abstract class Shelf extends Base implements HasTotal, \IteratorAggregate {
    use Loggable, Other { Loggable::log insteadof Other; Other::log as protected otherLog; }

    final public const int MAX = 0xFF, MIN = -1;
    var $legacy;
    private ?array $items = [];
    public static self|null $instance = null;
    public string $name { get => strtoupper($this->name); set(string $value) { $this->name = $value; } }
    public private(set) int $size = 0;

    public function __construct(protected readonly string $owner, iterable $items = [], ?callable $by = null, object ...$rest) { parent::__construct(); }
    public function __destruct() { unset($this->items); }
    public function __get(string $name): never { throw new \LogicException("No $name"); }
    public static function create(): static { return new static(...self::defaults(), owner: 'x'); }
    public function getIterator(): \Generator { yield from $this->items; yield 'key' => 1; }
    abstract protected function &restock(int &$amount): (Item&HasTotal)|false;
}

// Literals: every number, string and constant form.
$numbers = [42, 1_000, 0xFF, 0o17, 017, 0b1010, 3.14, .5, 6.02e+23, PHP_INT_MAX, M_PI, NAN, CURLOPT_URL, T_STRING, SEEK_SET];
$strings = ['single \' \\', "double \t \x41 \101 \u{e9} \$ $name $items[0] $object->name {$items['key']} ${name} {$object->run()}", `ls -la $dir`];
$heredoc = <<<HTML
  <b>$name</b> {$object->total()} \n
  HTML;
$nowdoc = <<<'TEXT'
  Raw $name
  TEXT;
$sql = "SELECT * FROM items WHERE name = 'box' -- comment" . 'SELECT `id` FROM items WHERE name = "box"';
$json = <<<JSON
  {"total": 1}
  JSON;
$pattern = ['/^(?<year>\d{4})-[a-z]+$/i', "/^\d{2,}[^a-z]$/"];
$nothing = [null, true, false, TRUE, __LINE__, __FILE__, __DIR__, __CLASS__, __METHOD__, Shelf::class, E_ALL];
[$first, , $second] = $list; ['key' => $value] = $map; list($a, list($b)) = $nested; $array = array('a' => 1, ...$numbers);

function classify(mixed $value, int $depth = 0): string {
    global $config; static $count = 0;
    return match (true) {
        is_null($value), $value === [] => 'nothing',
        $value instanceof Item && !$value?->isEmpty() => $value->name,
        default => throw new \InvalidArgumentException(sprintf('Unknown: %s %05.2f', gettype($value), 1.5)),
    };
}

$bits = (6 & 3) | (8 ^ ~1) << 2 >> 1; $x = -$a + $b * 2 / 3 % 4 ** 2 . 'text'; $order = $a <=> $b;
$bits += 1; $bits -= 1; $bits *= 2; $bits /= 2; $bits %= 7; $bits **= 2; $bits .= 'x'; $bits ??= 0;
$bits &= 1; $bits |= 2; $bits ^= 3; $bits <<= 1; $bits >>= 1; $bits++; --$bits;
$yes = $a == $b && $a != $b || $a <> $b and $a !== $b xor $a <= $b or !($a >= $b); $z = $yes ? 1 : ($a ?: 2) ?? 3;
$cast = (int) '5' + (float) 1 . (string) 2 . (bool) 3; $list = (array) 1; $object = (object) []; $copy = clone $object; $quiet = @$list[1];

for ($i = 0, $n = 10; $i < $n; $i += 2) { if ($i % 2 === 0) continue; else break 1; }
foreach ($items as $key => &$item): print $item; endforeach;
while (false): endwhile; do { $i--; } while ($i > 0);
switch ($i) { case 1: case 'a': break; default: goto done; }
try { $total = array_sum(array_map(fn (int $n): int => $n * 2, $numbers)); }
catch (\TypeError | \ValueError $error) { error_log($error->getMessage()); }
finally { $closure = static function (int $by) use ($total, &$x): int { return $by + $total; }; }
$class = new #[Priced] class (1) extends Shelf { public function total(int|float ...$scale): int { return 1; } };
$method = 'run'; $object->$method(...); $object::{$method}(); $$name = strlen(...); $piped = 'a' |> strtoupper(...);
isset($a, $b['x']) || empty($c) || die('failed'); require_once __DIR__ . '/other.php'; include 'x.php'; eval('return 1;');
echo $argc, $_SERVER['argv'][0], $GLOBALS['x'], \strlen('x'), namespace\helper(), PHP_EOL;
done:
if ($argc > 5) exit(0);
?>
<!doctype html>
<title><?= htmlspecialchars($title ?? 'Inventory') ?></title>
<?php if ($items): ?>
  <p class="count"><?php echo count($items); ?></p>
<?php elseif (false): ?>
<?php else: ?>
<?php endif; ?>
<footer>Done</footer>
