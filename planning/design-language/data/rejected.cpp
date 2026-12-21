// The design language also makes claims about what is NOT possible. Each
// declaration below must be rejected by the compiler, with the error quoted
// above it (GCC trunk, commit 3761f9ad102c):
//   node spike/scripts/run-node.mjs planning/design-language/data/rejected.cpp
// Expected: 7 errors, one per numbered case.
#include <meta>
using namespace std::meta;
struct Point { int x; Point(); };
int f(int);
int f(double);

// 1. A bubble cannot leave the workshop.
//    error: initializer of non-'constexpr' variable 'escaped' uses a consteval-only value
info escaped = ^^int;

// 2. A string of bubbles cannot be kept on a constexpr shelf.
//    error: ... is not a constant expression because it refers to a result of 'operator new'
constexpr auto kept = members_of(^^Point, access_context::unchecked());

// 3. ^^ takes a name, not an expression.
//    error: '^^' cannot be applied to this operand
constexpr info sum = ^^(1 + 2);

// 4. Nor a literal.
//    error: '^^' cannot be applied to this operand
constexpr info lit = ^^42;

// 5. A bubble holds one thing, not an overload set.
//    error: cannot take the reflection of an overload set
constexpr info over = ^^f;

// 6. A constructor cannot be named with ^^.
//    error: cannot take the reflection of an overload set
constexpr info ctor = ^^Point::Point;

// 7. A pack is many things.
//    error: parameter packs not expanded with '...'
template<class... Ts> struct Pack { static constexpr info r = ^^Ts; };
