/* = Tracks a small inventory = */
// = Line comment heading =
/**
 * @file c.c
 * @brief Documentation with *emphasis*, @b bold, @e italic and @c code.
 * @param[in,out] shelf The shelf to change
 * @return the total
 * TODO: finish
 */
#pragma once
#pragma mark - Includes
#include <stdatomic.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
#include <sys/types.h>
#include "missing.h"

#define MAX_ITEMS 10
#define MIN(a, b) ((a) < (b) ? (a) : (b))
#define LOG(format, ...) \
    printf("%s: " format "\n", #format, ##__VA_ARGS__)
#define JOIN(a, b) a##b
#undef UNUSED

#if defined(DEBUG) && MAX_ITEMS >= 10 || !0
#line 100 "other.c"
#elif __STDC_VERSION__ > 201710L
#error unsupported 'version'
#else
#warning "untested"
#endif
#ifndef GUARD
#ifdef __linux__
#endif
#endif

#if 0
This is disabled code.
#elif 0
So is this.
#else
int enabled;
#endif
#if 1
int used;
#else
This is disabled too.
#endif

/* A plain comment. */
/// A documentation line.
// Literals: every number, character and string form.
static const int decimal = 42, octal = 017, hex = 0xFF, binary = 0b1010;
const double real = 3.14, exponent = 6.02e+23, small = 1e-9, hex_float = 0x1.8p-2, big_float = 0x1p+4, separated = 1'000;
unsigned long long suffixes = 10ULL + 5u + 3L;
float single = 1.5f;
char letter = 'a', newline = '\n', octal_escape = '\101', hex_escape = '\x41';
const char *text = "tab\t quote\" %-5.2f %05d %s %% %llu" "joined \
across lines", *wide = (const char *)L"wide";

typedef enum { RED, GREEN = 2 } Color;
typedef uint32_t (*Callback)(void *context, size_t count);

struct Item {
    char name[MAX_ITEMS];
    uint8_t flags : 3;
    union { int64_t whole; float part; } price;
    struct Item *next;
    void (*run)(int, int);
};

extern volatile int counter;
pthread_mutex_t mutex;
uint32_t fixed;
size_t length;
mode_t mode;
_Atomic int total;
_Static_assert(sizeof(int) == 4, "int must be 32 bits");
[[nodiscard]] static inline int add(int a, int b);
int variadic(const char *restrict format, ...) __attribute__((format(printf, 1, 2)));

static inline int add(int a, int b) { return a + b; }

int classify(struct Item *item, Color color)
{
    switch (color) {
    case RED:
    case GREEN: break;
    default: return EXIT_FAILURE;
    }
    if (item == NULL || !item->flags) goto done;
    else if (item->price.whole != 0 && (*item).flags <= 3) item->flags = true;
    else item->next->flags = false;
    for (int i = 0; i < MAX_ITEMS; i++) {
        if (i % 2) continue;
        item->name[i] = (char)('a' + i);
    }
    while (counter-- > 0);
    do { __asm__ volatile("nop" : [out] "=r"(counter) : "r"(octal)); } while (0);
#if 0
    disabled();
#elif 0
    disabled();
#else
    enabled = 1;
#endif
#if 1
    used = 1;
#elif 1
    disabled();
#else
    disabled();
#endif
done:
    return color > 0 ? 1 : -1;
}

int main(int argc, char *argv[])
{
    struct Item *item = malloc(sizeof(struct Item)), copy = { .name = "box", .price.whole = 5 };
    auto int bits = (6 & 3) | (8 ^ ~1), numbers[] = { [0] = 1, 2 };
    bits += 1; bits -= 1; bits *= 2; bits /= 2; bits %= 7;
    bits &= 1; bits |= 2; bits ^= 3; bits <<= 1; bits >>= 1;
    bits = -bits * 2 / 3 + (bits << 2 >> 1);
    Callback callback = (Callback)&classify;
    LOG("%d items, %p", add(1, 2), (void *)item), callback(&copy, numbers[0]);
    memcpy(item, &copy, sizeof copy);
    item->next->run(1, 2);
    static_assert(sizeof(int) == 4, "message");
    free(item);
    return EXIT_SUCCESS;
}
