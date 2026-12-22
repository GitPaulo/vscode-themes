#!/usr/bin/env python3
"""Tracks a small inventory.

>>> total([1, 2])
3
"""
from __future__ import annotations

import asyncio
import re as regex
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass, field
from enum import Enum

# TODO: tags such as FIXME, XXX, HACK and BUG stand out in comments.
MAX = 10 + \
    20
INTEGERS = (1_000, 0xFF, 0o17, 0b1010, None, True, False, ...)
FLOATS = (3.14, 6.02e+23, 1e-9, .5, 2.5j, 0xBEEF, NotImplemented)
ESCAPES = "tab\t quote\" hex\x41 octal\101 \u00e9 \U0001F600 \N{BULLET}" 'single\n'
BYTES = b"raw \x00" + rb'\d' + Rb'\d' + Rb'''\d''' + b"""multi""" + b'''line'''
RAW, UNICODE = r"C:\new" r'\d' R'''\d''' rf"""{MAX}\d""", u"text"
MULTI = """double""" '''single'''
OLD_STYLE = "%s %(name)05.2f %%" % {"name": 1.5}, "{0} {name!r:>10} {{}}".format(1, name=2)
PATTERN = regex.compile(r"""(?ix)        # verbose
    ^ (?P<name> [a-z_\]\-]+ ) (?P=name)?  # named group and reference
    (?: \d{2,4}? | \w+ | [^\s\d] | . )*?  # alternatives, ranges and lazy quantifiers
    (?= x ) (?! y ) (?<= z ) (?<! w )     # lookarounds
    (?#inline comment) (a) \1 (?(1) b | c) \b \. \x41 \u0041 $""", regex.X)
SINGLE = regex.compile(r'[A-Z]+\Z') or regex.compile(R"\A(\d)")
total: Callable[[list[int]], int] = lambda items, *rest, scale=1, **options: sum(items) * scale
legacy = []  # type: list[int]
ignored = legacy  # type: ignore


class Level(Enum):
    r'A raw one-line docstring with \d.'
    LOW, HIGH = 1, 2


class Meta(type):
    def __new__(mcs, name, bases, namespace, /, **kwargs):
        return super().__new__(mcs, name, bases, namespace)


@dataclass(frozen=True, slots=True)
class Item[T: (int, float) = int]:
    r"""A raw docstring with \d."""
    name: str
    price: T = 0
    tags: list[str] = field(default_factory=list)

    @property
    def label(self) -> str:
        '''A single-quoted docstring.'''
        return f"{self.name!r:>{10}} {self.price:,.2f} {{literal}} {self.price=}" rf'\d{self}' F"""{self}"""


class Shelf(dict, metaclass=Meta, strict=True, **{}):
    __slots__ = ("items",)
    count = 0

    def __init__(self, *items: Item, strict: bool = False) -> None:
        self.items, self.strict = items, strict
        type(self).count += 1

    @classmethod
    def empty(cls):
        'A one-line docstring.'
        return cls(*[], **{})

    def __matmul__(self, other): return self.items @ other

    async def stream(self) -> AsyncIterator[Item]:
        async with asyncio.Lock() as lock, asyncio.timeout(1):
            async for item in self.stream():
                yield await item


type Pair[K, *Ts, **P] = tuple[K, *Ts]


def classify(value: object, /, *, depth: int = 0) -> str:
    global total
    count = 0

    def bump():
        nonlocal count
        count += 1
        yield from range(count)

    match value:
        case 0 | -1 | None:
            return "nothing"
        case [first, *_] if first is not None and depth <= 3:
            return "list"
        case {"name": str(name), **rest}:
            return name
        case Item(name="x") as item:
            return item.label
        case _:
            pass
    if (size := len(str(value))) > 10 or not value:
        raise ValueError(f"too long: {size}") from None
    elif size in (1, 2) and size not in {3} and value is value:
        assert size != 5, "never five"
    else:
        del count
    return "other"


def operators(a: int, b: int):
    a += 1; a -= 1; a *= 2; a /= 2; a //= 2; a %= 7; a **= 2; a @= b
    a &= 1; a |= 2; a ^= 3; a <<= 1; a >>= 1
    return a + b - a * b / a // b % a ** b, a & b | ~a ^ b << 1 >> 2, a < b == a != b >= a


if __name__ == "__main__":
    squares = [n ** 2 for n in range(10) if n % 2 == 0]
    lookup, unique = {k: v for k, v in enumerate("ab")}, {*squares}
    for index in squares[::-1]:
        if index > 5:
            continue
        break
    else:
        print("no break", end="", sep=", ")
    with open(__file__) as file: ...
    while False: ...
    try:
        exec("1 / 0")
    except* (ZeroDivisionError, TypeError) as group:
        print(group.exceptions, __file__, isinstance(group, BaseException))
    finally:
        asyncio.run(asyncio.sleep(0))
