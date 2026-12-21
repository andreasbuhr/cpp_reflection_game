#include <meta>
#include <string>
#include <vector>
#include <format>
#include <ranges>
#include <algorithm>

struct Player { int hp; int gold; double speed; std::string name; };

template <typename T>
consteval auto members() {
    return std::define_static_array(std::meta::nonstatic_data_members_of(
        ^^T, std::meta::access_context::unchecked()));
}

static_assert(members<Player>().size() == 4);
static_assert(std::meta::identifier_of(members<Player>()[3]) == "name");

// Sum all int members with an expansion statement and splices.
template <typename T>
constexpr int sum_ints(const T& t) {
    int s = 0;
    template for (constexpr auto m : members<T>())
        if constexpr (std::meta::type_of(m) == ^^int) s += t.[:m:];
    return s;
}

static_assert(sum_ints(Player{3, 7, 1.5, "x"}) == 10);
