#!/usr/bin/env ruby
# frozen_string_literal: true

# Tracks a small inventory.
# @param name [String] the item name
# TODO: finish
=begin
Block comment
=end

require 'json'
require_relative 'other' if false
BEGIN { puts 'first' }
END { puts 'last' }

# Literals: every number, string and symbol form.
NUMBERS = [1_000, 0xFF, 0o17, 017, 0b1010, 0d10, 3.14, 6.02e+23, 2r, 3i, 1.5ri].freeze
STRINGS = ['single \' \\', "double \t \x41 \101 \u00e9 \u{1F600} #{1 + 2} #@name #$0", %q(raw 'quoted'), %Q[inter #{1}], %(plain), ?a, `echo #{1}`, %x{ls}].freeze
SYMBOLS = [:name, :'quoted name', :"with #{1}", :+, :[]=, :save!, :valid?, %s(sym)].freeze
WORDS = %w[one two] + %W[a#{1} b] + %i[a b] + %I[c#{1}]
PATTERN = /^(?<year>\d{4})-(?:[a-z\-]|[[:alpha:]])+?\b(?=x)(?!y)(a|b)*\1 #{1} \u0041 # text$/imxo
OTHER = %r{^/path/(\w+)$}i
HEREDOC = <<~TEXT
  Expands #{NUMBERS.first} and \t
TEXT
RAW = <<-'RAW'
  Keeps #{this}
  RAW
QUERY = <<~SQL
  SELECT * FROM items WHERE id = 1;
SQL
HASH = { name: 'box', 'quoted': 1, :old => 2, 'string' => nil, 3 => true, **{} }.freeze

module Inventory
  class ShelfError < StandardError; end

  class Shelf < Struct.new(:items)
    include Enumerable
    extend Forwardable
    prepend Comparable
    attr_accessor :owner, :size
    attr_reader :name
    attr_writer :level
    alias_method :total, :size
    alias count size
    undef_method :level= if false

    MAX = 10
    @@count = 0
    @instances = []

    class << self
      def create(...) = new(...)
      private def secret; end
    end

    def initialize(name, *rest, size: 1, owner:, **options, &block)
      super()
      @name, @size = name, size
      @@count += 1
      block&.call(self)
    end

    def self.load(path) = File.open(path, 'r') { |file| JSON.parse(file.read) }
    def each(&) = items.each(&)
    def [](index) = items[index]
    def <=>(other) = size <=> other.size
    def empty? = !items&.any?
    def save!; yield self if block_given?; end
    define_method(:restock) { |amount = 1, *| self.size += amount }

    protected

    def helper; end

    private

    def method_missing(name, *args) = respond_to_missing?(name) ? public_send(name, *args) : super
  end
end

def classify(value)
  case value
  when nil then 'nothing'
  when 1..9, 10...20, Integer then 'number'
  when /^b/ then $~[0] + $1.to_s
  else raise ArgumentError, "Unknown: #{value.inspect}" unless value
  end
  case value
  in { name: String => name, size: 1.. => size } if size > 1 then name
  in [Integer | Float => first, *, ^value] then first
  in [] | nil then return
  end
end

bits = 6 & 3 | 8 ^ ~1 << 2 >> 1
bits += 1; bits -= 1; bits *= 2; bits /= 2; bits %= 7; bits **= 2; bits &= 1; bits |= 2; bits ^= 3; bits <<= 1; bits >>= 1
flag ||= true; flag &&= false; x = -bits * 2 / 3 % 4 ** 2 + 1
same = x == 1 && x != 2 || x === 3 and not x =~ /a/ or x !~ /b/
if x > 1 then puts x elsif x <= 0 && x >= -1 then print x else p x end
puts(x.zero? ? 'zero' : 'other') unless defined?(missing)
while x > 0 do x -= 1; next if x.odd?; break if x == 5 end
until x.zero? do x -= 1 end
for item in [1, 2] do puts item end
loop { break }
begin
  Integer('x')
rescue TypeError, ArgumentError => error
  warn error.message
  retry if false
rescue then nil
else puts 'fine'
ensure puts __method__.inspect, __FILE__, __LINE__, __dir__
end
double = ->(n, by: 2) { n * by }; triple = lambda { |n| n * 3 }; add = proc do |a, (b, c), *d; local| a + b end
[1, 2].map { _1 * 2 }.select(&:even?).each_with_index { |n, i| puts "#{n} #{i}" }.then { it }
printf("%05.2f %s\n", 1.5, $stdout.class); puts double.(2), double[3], ENV['HOME'], $PROGRAM_NAME, $!, $?, $:, ARGV
catch(:done) { throw :done }; at_exit { exit(0) }; Inventory::Shelf; ::Kernel.puts 'global'; self.then { nil }
__END__
Data after the end
