#include <meta>
#include <string_view>

struct Player { int hp; int gold; double speed; };

// Player's answer: name of the n-th data member
consteval std::string_view member_name(std::meta::info type, int n) {
    return std::meta::identifier_of(
        std::meta::nonstatic_data_members_of(
            type, std::meta::access_context::unchecked())[n]);
}

static_assert(member_name(^^Player, 0) == "hp");
static_assert(member_name(^^Player, 2) == "speed");

// Splice check
constexpr Player p{.hp = 3, .gold = 7, .speed = 1.5};
static_assert(p.[:std::meta::nonstatic_data_members_of(
                  ^^Player, std::meta::access_context::unchecked())[1]:] == 7);
