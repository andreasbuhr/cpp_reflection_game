#include <meta>

struct Point { int x; int y; };

// Player's answer goes here:
constexpr std::meta::info r = ^^int;

// Hidden checks:
static_assert(std::meta::identifier_of(r) == "Point");
static_assert(std::meta::nonstatic_data_members_of(
                  r, std::meta::access_context::unchecked()).size() == 2);
