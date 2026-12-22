//! Tracks a small inventory.
#![allow(dead_code, unused)]

extern crate alloc;
use std::collections::{hash_map::{self, Entry}, HashMap as Map};
use std::fmt::{self, Display};
use crate::shelf::*;

/* Block comments /* can nest */ like this. */
/** A documentation block. */
/// # Literals
/// Every number, character and string form, with `code`.
const NUMBERS: (i32, u8, i64, f64, f32, usize) = (1_000, 0xFFu8, 0o17 + 0b1010_i64, 6.02e+23, 1.5f32, 10usize);
static mut SMALL: f64 = 1e-9 + 3.14;
const LETTERS: [char; 4] = ['a', '\n', '\x41', '\u{1F600}'];
const BYTES: &[u8] = b"bytes\x00\\";
const BYTE: u8 = b'a';
const TEXT: &str = "tab\t quote\" \u{e9} continued \
    line";
const RAW: &str = r#"raw "quoted" \n"#;
const RAW_BYTES: &[u8] = br##"raw "# bytes"##;
const FLAGS: (bool, Option<()>) = (true, None);

mod shelf {
    pub(crate) struct Unit;
    pub(super) type Id = u128;
    pub(in crate::shelf) const LIMIT: isize = -1;
}

#[derive(Debug, Clone, PartialEq, Default)]
#[repr(u8)]
pub enum Level { #[default] Low = 1, High { value: i8 }, Pair(i16, i16), }

#[derive(Debug)]
pub struct Item<'a, T: ?Sized + 'a, const N: usize = 4> where T: Display {
    pub name: &'a str,
    tags: [&'static str; N],
    price: Box<T>,
}
struct Meters(f64);
union Value { whole: u32, part: f32 }

pub trait Stock<Rhs = Self>: Send + Sync {
    type Output<'a> where Self: 'a;
    const LIMIT: usize = 10;
    fn total(&self) -> Self::Output<'_>;
    fn restock(&mut self, amount: impl Into<u64>) -> Result<(), Box<dyn std::error::Error>> { Ok(()) }
}

impl<'a, T: Display + ?Sized> fmt::Display for Item<'a, T> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} {:>8.2} {:?} {{literal}} {name}", self.name, 1.5, self.tags, name = self.name)
    }
}
unsafe impl Send for Meters {}

macro_rules! shelf {
    () => { Vec::new() };
    ($first:expr $(, $rest:ident)* $(,)?) => {{ let mut items = vec![$first]; $(items.push($rest);)* items }};
    (@inner $kind:ty, $body:block, $token:tt) => { $crate::Item };
}

unsafe extern "C" { fn abs(input: i32) -> i32; }
#[inline(always)] #[cfg(all(unix, not(test)))] #[must_use = "check it"]
pub const extern "C" fn square(n: i32) -> i32 { n * n }

fn classify(value: Option<&Level>, number: u32) -> &'static str {
    match value {
        None => "nothing",
        Some(Level::High { value: v @ 1..=9, .. }) if *v != 5 => "high",
        Some(&Level::Pair(ref a, _)) | Some(&Level::Pair(_, ref a)) => { println!("{a:?}"); "pair" }
        _ => match number { 0 => "zero", 1 | 2 => "few", 3..10 => "some", _ => unreachable!() },
    }
}

async fn load(url: String) -> Result<Vec<u8>, std::io::Error> {
    let body = async move { url.into_bytes() }.await;
    let first = body.first().copied().ok_or(std::io::ErrorKind::NotFound)?;
    if first == b'x' { return Err(std::io::Error::other("failed")); }
    Ok(body)
}

fn main() {
    let mut bits: u32 = 6 & 3 | 8 ^ !1 << 2 >> 1;
    bits += 1; bits -= 1; bits *= 2; bits /= 2; bits %= 7;
    bits &= 1; bits |= 2; bits ^= 3; bits <<= 1; bits >>= 1;
    let (x, y): (f64, _) = (-1.0 * 2.0 / 3.0 % 4.0, bits as f32);
    let add = |a: i32, b: i32| -> i32 { a + b };
    let shared = move || bits;
    let found = 'outer: loop {
        for i in (0..10).rev().step_by(2) {
            if i % 2 == 0 && i >= 4 || !true { continue 'outer; } else { break 'outer Some(i); }
        }
    };
    while let Some(n) = found { if n <= 1 { break; } }
    let Some(value) = found else { panic!("missing {}", 1) };
    let item = Item { name: "box", tags: ["a"; 4], price: Box::new(5) };
    let copy = Meters { 0: item.tags.iter().map(|t| t.len() as f64).sum::<f64>() };
    unsafe { let pointer = &raw const SMALL as *const f64; let _ = *pointer; SMALL = 2.0; }
    let r#type = shelf![1, value]; dbg!(&r#type[..], &mut bits, copy.0);
    let _: extern "C" fn(i32) -> i32 = square; let _: *mut i32 = std::ptr::null_mut();
    assert_eq!(classify(None, 1), "nothing", "message {}", x); eprintln!("{:#x} {0} {:width$}", 255, 1, width = 5);
}
