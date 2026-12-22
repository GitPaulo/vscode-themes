@file:JvmName("Inventory")

package dev.example.inventory

import kotlin.math.*
import kotlinx.coroutines.flow.Flow as Stream

/* Block comments /* can nest */ like this. */
/**
 * Tracks a small inventory, see [Item].
 * @param T the item type
 * @property name the shelf name
 */
@Target(AnnotationTarget.CLASS) @Retention(AnnotationRetention.SOURCE)
annotation class Priced(val value: String = "free", vararg val limits: Int)

// Literals: every number, character and string form.
const val MAX = 1_000
val numbers = listOf(42, 0xFF, 0b1010, 10L, 5u, 7UL, 3.14, 1.5f, 6.02e+23, .5)
val letters = charArrayOf('a', '\n', '\u00e9', '\'')
val strings = arrayOf("tab\t quote\" \$ \u00e9 $MAX ${numbers.size + 1}", """raw "$MAX" \n ${"nested"}""")
val nothing: Any? = null; val flags = true to false

enum class Level(val rank: Int) { LOW(1), HIGH(2) { override fun next() = LOW }; open fun next(): Level = HIGH; companion object }
data class Item(val name: String, var price: Double = 1.5, private val tags: List<String> = emptyList()) : Comparable<Item> {
    override operator fun compareTo(other: Item): Int = price.compareTo(other.price)
}
data object Empty; @JvmInline value class Meters(val value: Double)
sealed interface Stock<out T>; fun interface Rule<in T> { fun check(value: T): Boolean }
typealias Handler<T> = suspend (T, Int) -> Unit
expect class Platform; external fun native(): Int

@Priced("low", limits = [1, 2])
abstract class Shelf<T : Item> @JvmOverloads internal constructor(protected val size: Int = 0) : Base(size), Stock<T>, List<T> by emptyList() where T : Any {
    lateinit var owner: String; val label by lazy { "shelf" }
    var count: Int = 0
        get() = field + 1
        private set(value) { field = value }
    init { require(size >= 0) { "negative" } }
    constructor(name: String) : this(name.length) { this.owner = name }

    abstract fun restock(amount: Int)
    @Throws(Exception::class) protected open suspend fun load(vararg urls: String): Stream<T>? = null
    final override fun toString() = super<Base>.toString()
    inner class Row { val shelf = this@Shelf }; companion object Factory { @JvmStatic fun create() = Unit }
    operator fun get(index: Int) = index; infix fun with(other: Shelf<*>) = this
}
object Registry : Runnable { override fun run() {} }

tailrec fun gcd(a: Int, b: Int): Int = if (b == 0) a else gcd(b, a % b)
inline fun <reified T> List<*>.only(crossinline test: (T) -> Boolean, noinline log: () -> Unit = {}): List<T> = filterIsInstance<T>().filter { test(it) }
fun Item.discount(by: Double) = price * by
val String.words: Int get() = split(" ").size
context(shelf: Shelf<Item>) fun Item?.orEmpty() = this ?: Item("empty")

fun classify(value: Any?): String = when (value) {
    null -> "nothing"
    is Int, !is String -> "number"
    in 1..10, !in 0 until 5 -> "range"
    is Item if value.price > 1 -> value.name
    else -> throw IllegalArgumentException("Unknown: $value")
}

suspend fun main(args: Array<String>) {
    var bits = (6 and 3) or (8 xor 1.inv()) shl 2 shr 1; val x = -1 * 2 / 3 + 4 - 5 % 6
    bits += 1; bits -= 1; bits *= 2; bits /= 2; bits %= 7
    bits++
    --bits
    val same = x == 1 && x != 2 || !(x <= 3) && x >= 4 && args === args && args !== null
    val length = args.firstOrNull()?.length ?: 0; val sure = args[0]!!; val cast = nothing as? String ?: sure as String
    outer@ for ((index, item) in args.withIndex()) { if (index % 2 == 0) continue@outer else break@outer }
    for (i in 10 downTo 0 step 2) print(i); for (i in 0..<5) println(i)
    while (bits > 0) bits--; do { bits++ } while (bits < 1)
    val (name, price) = Item("box"); val (_, second) = 1 to 2
    val double: (Int) -> Int = { it * 2 }; val add = fun(a: Int, b: Int): Int { return a + b }; val reference = ::classify; val type = Item::class.java
    listOf(1, 2).map(double).forEach label@{ if (it == 0) return@label; println(it) }
    val listener = object : Rule<Int> { override fun check(value: Int) = value > 0 }
    val parsed = try { sure.toInt() } catch (error: NumberFormatException) { 0 } finally { println("done") }
    assert(same); typeOf<List<out Item>>(); val `quoted name` = dynamic
}
