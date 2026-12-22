/*
 * Tracks a small inventory.
 */
package dev.example.inventory;

import java.util.*;
import java.util.function.Function;
import static java.lang.Math.max;

/**
 * A shelf of {@link Item items}, with {@code code} and <b>markup</b>.
 *
 * @param <T> the item type
 * @see Item#name()
 * @see <a href="https://example.com">docs</a>
 * @throws IllegalStateException when empty
 * @since 1.0
 */
public abstract sealed class Shelf<T extends Item & Comparable<T>> extends Base implements Iterable<T>, AutoCloseable permits Shelf.Small, Shelf.Large {
    /**/
    // A plain comment.
    /* Literals: every number, character and string form. */
    static final int DECIMAL = 1_000, HEX = 0xFF_FF, OCTAL = 017, BINARY = 0b1010;
    static final long LONG = 10L;
    static final double REAL = 3.14, EXPONENT = 6.02e+23, SMALL = 1e-9d, HEX_FLOAT = 0x1.8p-2;
    static final float SINGLE = 1.5f;
    static final char LETTER = 'a', NEWLINE = '\n', UNICODE = '\u00e9', OCTAL_ESCAPE = '\101';
    static final String TEXT = "tab\t quote\" \u00e9 %5.2f";
    static final String BLOCK = """
        {"raw": "\n"} \
        """;
    static final boolean YES = true, NO = false;
    static final Object NOTHING = null;

    enum Level implements Runnable {
        LOW(1), HIGH(2) { @Override public void run() {} };
        private final int rank;
        Level(int rank) { this.rank = rank; }
        public void run() {}
    }

    @Deprecated(since = "1", forRemoval = false) @interface Priced { String value() default "free"; int[] limits() default {1, 2}; Class<?> type() default Object.class; }
    record Item(@Priced("low") String name, double price, String... tags) { Item { Objects.requireNonNull(name); } }
    interface Stock<K, V> { V get(K key); default int count() { return 0; } private static void log() {} }
    static final class Small extends Shelf<Item> {}
    static non-sealed class Large extends Shelf<Item> {}

    protected transient volatile int size;
    private final List<? super T> items = new ArrayList<>();
    private String[] names;
    private int[][] grid = new int[3][], cells = {{1, 2}, {3}};

    static { System.out.println("loaded"); }
    { size = 1; }

    protected Shelf() { this(10); }
    Shelf(int size) { super(); this.size = size; }

    public abstract void restock(int amount) throws java.io.IOException, IllegalStateException;
    public synchronized native int count();
    static int sum(int... values) { return values.length; }
    static strictfp <A, B extends Number> B convert(A value, Function<? super A, ? extends B> by) { return by.apply(value); }

    static String classify(Object value) {
        return switch (value) {
            case null -> "nothing";
            case Integer n when n > 0 && n <= 10 -> "number";
            case Item(var name, double price, _) -> { yield name; }
            case String text -> text;
            case Level.LOW, Level.HIGH -> "level";
            default -> throw new IllegalArgumentException("Unknown: " + value);
        };
    }

    @Override @SuppressWarnings({"unchecked", "rawtypes"})
    public void close() throws Exception {
        assert size >= 0 : "negative";
        int bits = (6 & 3) | (8 ^ ~1), other = size > 0 ? +size : -size;
        bits += 1; bits -= 1; bits *= 2; bits /= 2; bits %= 7; bits &= 1; bits |= 2; bits ^= 3;
        bits <<= 1; bits >>= 1; bits >>>= 1; bits = bits << 2 >> 1 >>> 1; bits++; --bits;
        outer:
        for (int i = 0, n = 10; i < n && i != 5 || !YES; i += 2) {
            for (final var item : List.of(1, 2)) { if (item % 2 == 0) continue outer; else break outer; }
        }
        while (bits-- > 0) ;
        do { bits = max(bits, 1) * 2 / 3; } while (bits < 1);
        switch (bits) { case 1: break; default: return; }
        synchronized (this) { wait(); }
        Runnable task = () -> {}, reference = this::restock, make = ArrayList::new;
        Function<Integer, Integer> square = (final Integer x) -> x * x;
        try (var reader = new Scanner(System.in); reader) {
            if (NOTHING instanceof String text && !text.isEmpty()) reader.nextLine();
            else if (((Object) bits) instanceof Item(String name, var price, var tags)) throw new Exception(name);
        } catch (IllegalStateException | IllegalArgumentException error) {
            throw new RuntimeException(error);
        } finally {
            new Object() { int field = 1; void run() { Shelf.super.toString(); } }.run();
        }
    }
}
