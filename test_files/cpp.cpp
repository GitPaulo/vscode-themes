/* = Tracks a small inventory = */
// = Line comment heading =
/**
 * @brief Tracks a small inventory.
 * @tparam T The item type, with *emphasis*, @b bold, @e italic and @c code
 * @param[in] shelf The shelf
 * TODO: finish
 */
module;
#include <compare>
#include <concepts>
#include <coroutine>
#include <string>
#include <vector>
#include "local.hpp"
#include LOCAL_HEADER
import <vector>;
#pragma mark - Macros
#define SQUARE(x) ((x) * (x))
#define LOG(format, ...) \
    printf(#format, ##__VA_ARGS__)
#undef LOG
#line 100 "other.cpp"
#if defined(DEBUG) || __cplusplus >= 202002L
#error unsupported version
#endif
#ifndef GUARD
#pragma once
#endif

using namespace std::literals;
using std::string, std::vector;
namespace fs = std::filesystem;
typedef unsigned long ulong_t;
typedef int (*Callback)(void *context, int count);
typedef struct { int a; } Plain;

/* A plain comment. */
/// A documentation line.
// Literals: every number, character and string form.
constexpr auto numbers = 1'000 + 0xFF + 017 + 0b1010 + 10ULL + 0x1.8p-2 + 0x1p+4 + 3.14f + 6.02e+23L + 1e-9;
constinit char16_t unicode = u'\u00e9';
const char *text = "tab\t quote\" hex\x41 octal\101 \U0001F600" u8"utf-8" "%5.2f\n", letter = 'a';
auto raw = R"json({"raw": "\n"})json", wide = L"wide", owned = "text"s, pattern = R"regex([a-z]+\d)regex", query = R"sql(SELECT 1)sql", shader = R"glsl(void main() {})glsl";
auto custom = "km"_unit + 'c'_letter + 'c'letter + "continued \
line";
auto delay = 250ms;
void *nothing = nullptr;
bool yes = true, no = false;

long double operator""_kg(long double value) { return value; }

enum class Level : unsigned char { Low = 1, High };

template <typename T>
concept Priced = requires(T item) {
    { item.price() } -> std::convertible_to<double>;
    typename T::value_type;
    requires sizeof(T) > 1;
};

template <typename T, int Size = 10, template <typename> class Box = std::vector, typename... Rest>
    requires Priced<T> || std::integral<T>
class Shelf final : public virtual Base, private Mixin<T> {
public:
    using value_type = T;
    friend class Store;
    explicit Shelf(int size = 0) noexcept : size_{size}, items_(size) {}
    Shelf(const Shelf &) = delete;
    Shelf(Shelf &&other) = default;
    virtual ~Shelf() = default;

    [[nodiscard("check it")]] virtual auto total() const -> double override;
    auto operator<=>(const Shelf &) const = default;
    Shelf &operator+=(const T &item) & { return *this; }
    T &operator[](std::size_t index) { return items_[index]; }
    explicit operator bool() const { return !items_.empty(); }
    static inline int count = 0;

protected:
    virtual void restock() = 0;

private:
    mutable int size_;
    Box<T> items_;
    volatile thread_local static int cache;
};

template <> class Shelf<int> {};
template <typename... Args> auto sum(Args &&...args) { return (args + ... + 0); }
extern "C" { int legacy(int argc, ...); }
extern int external;
class Declared; struct Known; union Either; enum class Choice;
void take(class Shelf shelf, struct Point point, union Value value, enum Level level, const int fixed, int list[], int (*callback)(int));
int __stdcall windows();
pthread_mutex_t mutex;
inline const int table[3] = {1, 2, 3};
template class Shelf<double>;
template <typename T> Shelf<T>::Shelf(int size) : size_{size}, items_(size) {}
template <typename T> Shelf<T>::~Shelf() {}
template <typename T> int Shelf<T>::total() const { return 0; }
Shelf &Shelf::operator=(const Shelf &other) { return *this; }
int Counter::count(int by) { return by; }
Counter::Counter(int start) : start(start) {}
Counter::~Counter() { delete this; }
Counter &Counter::operator+=(int by) { return *this; }
Counter::operator int() const { return 1; }
void *operator new[](std::size_t size);
union Value { int whole; float part; };
struct [[gnu::packed, deprecated]] alignas(16) Point { int x, y : 4; };

namespace tools::math {
inline namespace v1 {
consteval int square(int n) { return n * n; }
}
}

std::generator<int> ids(int start) {
    while (true) co_yield start++;
    co_await std::suspend_always{};
    co_return;
}

int main(int argc, char **argv) try {
    auto [x, y] = Point{.x = 1, .y = 2};
    auto lambda = [&, x = x + 1, this]<typename T>(T &&value) mutable noexcept -> decltype(auto) { return value; };
    if constexpr (sizeof...(argv) > 0) return 1;
    else if (auto it = find(x); it != end and not no) throw std::runtime_error("failed");
    for (const auto &item : vector<int>{1, 2, 3}) { if (item % 2 == 0) continue; else break; }
    for (int i = 0; i < 10 && i >= 0; ++i, --y);
    switch (static_cast<Level>(x)) {
    case Level::Low: [[fallthrough]];
    default: goto done;
    }
    do { x += 1; x -= 1; x *= 2; x /= 2; x %= 7; x &= 1; x |= 2; x ^= 3; x <<= 1; x >>= 1; } while (!x);
    x = (6 & 3) | (8 ^ ~1) | (x << 2 >> 1), y = x > 0 ? -x : +y;
    int *pointer = new int[3]{1, 2}, &reference = *pointer;
    delete[] pointer; delete &reference;
    auto same = typeid(x) == typeid(y) ? reinterpret_cast<long>(pointer) : const_cast<int &>(x);
    dynamic_cast<Derived *>(this)->*member = alignof(int), std::move(lambda)(tools::math::square(2));
    static_assert(std::is_same_v<int, decltype(x)>, "must be int");
    asm volatile("nop" : [out] "=r"(x) : "r"(y));
    Point origin(1, 2), corner{3, 4};
    Known known;
    int (*handler)(int) = &legacy;
    decltype(x) copy = x;
    typename T::value_type nested;
    using Alias = int;
    MACRO_CALL(x), object.member.inner->field, object.*pointer, camelCase = m_member;
    std::vector<int>::iterator it = tools::math::make<int>(1);
done:
    std::cout << std::format("{:>5}", x) << std::endl;
    return EXIT_SUCCESS;
} catch (const std::exception &error) {
    std::cerr << error.what();
} catch (...) {
    throw;
}
