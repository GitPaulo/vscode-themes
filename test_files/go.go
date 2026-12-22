//go:build !windows

// Package main tracks a small inventory.
package main

import (
	"context"
	"errors"
	"fmt"
	. "math"
	str "strings"
	"sync"
	_ "time/tzdata"
	"unsafe"
)

/* Literals: every number, rune and string form. */
const (
	decimal, octal, legacy = 1_000, 0o17, 017
	hex, binary            = 0xFF_FF, 0b1010
	float, exponent        = 3.14, 6.02e+23
	small, hexFloat        = 1e-9, 0x1.8p-2
	bigHex                 = 0x1p+4
	imaginary              = 2.5i
	letter, newline        = 'a', '\n'
	escapes                = "tab\t quote\" hex\x41 octal\101 unicode\u00e9 \U0001F600"
	raw                    = `raw \n string`
)

type Level uint8

const (
	Low Level = iota
	High
	_
)

// Number is a type set; ~ includes derived types.
type Number interface {
	~int | ~int64 | ~float64
}

type (
	ID                        = string
	Pair[K comparable, V any] struct {
		Key   K `json:"key" db:"id"`
		Value V
	}
	Stock interface {
		fmt.Stringer
		Count() (total int, err error)
	}
	Shelf struct {
		*sync.RWMutex
		Items       map[ID]*Item
		small, big  [4]byte
		grid        [][]rune
		in          <-chan int
		out         chan<- error
		hook        func(name string, args ...any) bool
		kinds       struct{ a, b complex128 }
		size, total uintptr
	}
	Item struct {
		Name  string
		Price float32
		Tags  []string
	}
)

var ErrEmpty = errors.New("empty shelf")
var u8, u16, u32, u64, i8, i16, i32 = uint8(1), uint16(2), uint32(3), uint64(4), int8(5), int16(6), int32(7)

func (s *Shelf) Count() (total int, err error) {
	s.RLock()
	defer s.RUnlock()
	if s == nil || len(s.Items) == 0 {
		return 0, fmt.Errorf("count %q at %5.2f%%: %w", "shelf", 0.5, ErrEmpty)
	}
	return len(s.Items), nil
}

func (Item) String() string { return "item" }

func Sum[T Number](values ...T) (sum T) {
	for _, v := range values {
		sum += v
	}
	return
}

func classify(value any) (label string) {
	switch v := value.(type) {
	case nil:
		label = "nothing"
	case int, *Item:
		label = fmt.Sprintf("%T %[1]v %+d", v, 1)
	default:
		panic("unknown")
	}
	switch n := len(label); {
	case n > 3 && n <= 9, n != 5:
		fallthrough
	default:
		return label
	}
}

func main() {
	ctx, cancel := context.WithCancel(context.Background())
	defer func() {
		if r := recover(); r != nil {
			fmt.Println("recovered:", r)
		}
	}()
	jobs, done := make(chan int, 3), make(chan struct{})
	go func() { defer close(done); jobs <- <-jobs }()

	bits := 6&3 | 8 ^ 1&^2<<4>>1
	bits += 1
	bits -= 1
	bits *= 2
	bits /= 2
	bits %= 7
	bits &= 1
	bits |= 2
	bits ^= 3
	bits <<= 1
	bits >>= 1
	bits &^= 1
	bits++
	bits--
	point := &Pair[string, float64]{Key: "x", Value: -Sqrt(+Pi) * 2 / 3}
	matrix := [...][2]bool{{true, false}, {!true, 1 >= 2}}

outer:
	for i := 0; i < cap(jobs); i++ {
		select {
		case job, ok := <-jobs:
			if !ok {
				break outer
			} else if job%2 == 0 {
				continue outer
			}
		case <-ctx.Done():
			goto end
		default:
			cancel()
		}
	}
end:
	list := append([]string{"a"}, str.Split("b,c", ",")...)
	copy(list[1:], list[:2])
	delete(map[string]int{"a": 1}, "a")
	clear(list)
	fmt.Println(new(Item), min(1, 2), max(3, 4), real(imaginary), imag(complex(1, 2)), ^bits)
	print(unsafe.Sizeof(matrix), *point, Sum(1, 2), classify(High))
	println(len(list), byte(1), error(nil), rune('z'), string(letter))
}
