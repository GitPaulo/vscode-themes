#!/usr/bin/env dotnet
#:sdk Microsoft.NET.Sdk
#:package Example@1.0.0
#:property LangVersion=preview
#:project ../Lib
#:ref ../Lib.dll
#:include *.cs
#:exclude bin/*.cs
#define TRACE
#undef DEBUG
#nullable enable
#pragma warning disable CS0168, CS0219
#pragma checksum "file.cs" "{406EA660-64CF-4C82-B6F0-42D48172A799}" "ab007f1d23d9"
#line 100 "other.cs"
#line hidden
#line default
#pragma warning restore CS0168
extern alias Legacy;
global using System.Text;
using static System.Math;
using Pair = (string Name, decimal Price);
using System.Runtime.CompilerServices;

[assembly: InternalsVisibleTo("Tests")]
namespace Inventory;

/// <summary>Tracks a small <see cref="Shelf{T}"/> inventory &amp; more.</summary>
/// <param name='name'>The item name</param>
/// <x:tag x:name="value" /> <!-- An XML comment --> <![CDATA[raw <text>]]>
public record Item(string Name, decimal Price = 1.5m) : IComparable<Item>
{
    public required string[] Tags { get; init; } = [];
    public int CompareTo(Item? other) => Price.CompareTo(other?.Price ?? 0);
}
public readonly record struct Point(int X, int Y);
public union Shape(Point, Item);
[Flags] public enum Level : byte { None = 0, Low = 1 << 0, High = 1 << 1 }
public delegate TResult Convert<in T, out TResult>(ref T value, params object[] rest);

// A plain comment.
/* Literals: every number, character and string form. */
file static class Literals
{
    const double Real = 3.14, Exponent = 6.02e+23, Small = 1e-9d;
    static readonly object[] Numbers = [1_000, 0xFF_FF, 0b1010, 10UL, 5u, 3L, 1.5f, 2.5m, .5];
    static readonly char[] Letters = ['a', '\n', '\x41', '\u00e9', '\''];
    const string Escapes = "tab\t quote\" \u00e9 \U0001F600", Verbatim = @"C:\new ""quoted""";
    static string Interpolated(int n) => $"{n,5:N2} {{literal}} {(n > 0 ? "yes" : "no")}" + $@"C:\{n}" + @$"{n}";
    const string Raw = """
        {"raw": "\n"}
        """;
    static string RawInterpolated(int n) => $$"""{"value": {{n}}}""";
    static ReadOnlySpan<byte> Utf8 => "utf-8"u8;
}

public interface IShelf<T> where T : class?, IComparable<T>, new() { int Count { get; } static abstract T Create(); }

public abstract unsafe partial class Shelf<T> : IShelf<T>, IDisposable where T : class, IComparable<T>, new()
{
    private protected readonly List<T> _items = new();
    protected internal volatile int _version;
    internal static event EventHandler<EventArgs>? Changed;
    public event Action Restocked { add { _version++; } remove { _version--; } }
    fixed byte _buffer[16];

    static Shelf() { }
    protected Shelf(int size) : this() => _version = size;
    public Shelf() : base() { }
    ~Shelf() => Dispose();

    public int Count { get => field; private set => field = value; }
    public T this[int index] { get { return _items[index]; } set { _items[index] = value; } }
    public T? this[Index index] => _items?[index];
    public static T Create() => new();
    public virtual void Dispose() => GC.SuppressFinalize(this);
    public abstract void Restock();
    public sealed override string ToString() => base.ToString()!;
    [DllImport("lib")] private static extern int Native(in int a, out int b, ref readonly int c);

    public static Shelf<T> operator +(Shelf<T> a, T b) => a;
    public static implicit operator int(Shelf<T> shelf) => shelf.Count;
    public static explicit operator Shelf<T>(int size) => null!;
    public static bool operator true(Shelf<T> s) => true;
    public static bool operator false(Shelf<T> s) => false;
}

public static class Program
{
    // An indented comment.
    static void Limits<T, U, V>(T a, U b, V c) where T : notnull where U : unmanaged where V : allows ref struct { }
    static void Fallback<T>(T? a) where T : default { }
    static string @class = "escaped";
    extension(string text) { public int Words => text.Split(' ').Length; }
    static IEnumerable<int> Ids(this int start) { while (true) { yield return start++; if (start > 10) yield break; } }

    static string Classify(object? value) => value switch
    {
        null => "nothing",
        > 0 and <= 10 or 42 => "number",
        string { Length: > 3 } text when text != "" => text,
        (int)Level.Low => "cast",
        [1, .. var middle, _] => "list",
        Item(var name, _) and not { Price: 0 } => name,
        _ => throw new ArgumentException($"Unknown: {nameof(value)}", nameof(value)),
    };

    public static async Task<int> Main(string[] args)
    {
#region Queries
        var query = from item in new List<Item>()
                    join other in args on item.Name equals other into matches
                    let total = item.Price * 2
                    where total > 1 && item.Name is not null
                    orderby item.Name ascending, total descending
                    group item by item.Name into groups
                    select new { groups.Key, Count = groups.Count() };
#endregion
        int Local(int x) => x is > 0 ? +x : -x;
        dynamic anything = default(int); nint native = sizeof(int); var type = typeof(List<>);
        int bits = (6 & 3) | (8 ^ ~1), (a, b) = (1, 2);
        bits += 1; bits -= 1; bits *= 2; bits /= 2; bits %= 7; bits &= 1; bits |= 2; bits ^= 3;
        bits <<= 1; bits >>= 1; bits >>>= 1; bits = bits << 2 >> 1 >>> 1; args ??= []; bits++; --bits;
        var range = args[1..^1]; var copy = new Item("box") with { Price = 2 }; ref int alias = ref bits;
        Func<int, int> square = static x => x * x; Action<int> log = delegate (int x) { Console.WriteLine(x); };
        if (args.Length == 0 || !args.Any() && true != false) goto Done;
        else if (args is ["--help", ..]) return 1;
        else Local(checked(bits + 1));
        switch (bits) { case 1: goto case 2; case 2: goto default; case > 5 when a >= b: break; default: break; }
        for (var i = 0; i < 10; i += 2) { if (i % 2 == 0) continue; break; }
        foreach (var (key, count) in query.Select(q => (q.Key, q.Count))) Console.Write($"{key}: {count}");
        await foreach (var line in ReadAsync().ConfigureAwait(false)) { }
        do { unchecked { bits--; } } while (bits > 0);
        lock (args) { using var stream = File.OpenRead("a"); await using (stream) { } }
        unsafe { fixed (int* pointer = new int[1]) { *pointer = 1; int* next = &*pointer; next->ToString(); Span<int> s = stackalloc int[4]; } }
        try { object boxed = (object)bits as string ?? "none"; }
        catch (InvalidOperationException error) when (error.Message.Contains('x')) { throw; }
        catch { }
        finally { Legacy::System.Console.WriteLine(__arglist()); Legacy::Type value = new Legacy::Type(); }
    Done:
        return await Task.FromResult(0);
    }
}
#if TRACE && !DEBUG || (NET && true != false)
#warning untested
#elif RELEASE
#error unsupported
#else
#endif
