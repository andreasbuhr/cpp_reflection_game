// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The projects of the project room: six pieces of everyday programming, each
// a function to write, with tests that the compiler runs. One test can be
// seen; the others are only compiled, and the player learns their names.
//
// The projects are apart from the learning: nothing here reads or writes the
// log of answers. A project only asks how many tools Theo has, to open.
//
// Each project is written so that it can be solved with the tools that are
// learned by then (`after`) and with C++17. game/tools/check-projects.mjs
// compiles the sample solution of each, and some wrong ones.

import { tidy, tidyExpr, sentence, plain, hintFor, follows, bulletHelps, madeIn } from './explain.js';
import { PROBE_BASE, probes, readProbe } from './probe.js';

export { madeIn, PROBE_BASE };

/**
 * @typedef {object} Project
 * @property {string} id
 * @property {number} after      how many tools Theo needs before the project opens
 * @property {string} title      what stands in the room
 * @property {string} short      its name on the sign
 * @property {string} job        what it is in everyday programming
 * @property {string} thing      which drawing it has in the room (room.js)
 * @property {string[]} task     paragraphs; `code` in backticks; a paragraph that starts with "- " is a list item
 * @property {string[]} includes headers besides <meta>; not shown
 * @property {string} given      code above the player's: read-only
 * @property {string} behind     what the workshop gives, defined out of sight after `given`
 * @property {string} start      what stands in the player's part at the very beginning
 * @property {string} shown      the test that can be seen: read-only, below the player's code
 * @property {{ name: string, code: string }[]} tests  the tests that cannot be seen
 * @property {string[]} uses     what the code must contain, where no test can tell
 * @property {string} solution   one solution, shown only after the project is finished
 * @property {{ why: string, code: string, fails: string[] }[]} wrong  for the checker: solutions with a flaw, and the tests that must catch it
 */

/** A project opens for every so many tools. */
export const PROJECT_EVERY = 10;

const CTX = 'constexpr auto ctx = std::meta::access_context::unchecked();';

/** @type {Project[]} */
export const PROJECTS = [
  {
    id: 'label-maker', after: 10, title: 'The label maker', short: 'Label maker', job: 'Command line options', thing: 'labels',
    task: [
      'The saw is started from the command line, and its options are the members of `Settings`. Write `flag`: it takes the reflection of a member and returns the name of its option. Then an option can never be called something else than its member, whoever renames one or adds one.',
      'The rules:',
      '- Two hyphens, then the name of the member: `depth` gives `--depth`',
      '- An underscore becomes a hyphen: `max_retries` gives `--max-retries`',
      '- An underscore at the end is left out: `default_` gives `--default`',
      '- Two options also have a short form, which comes first: `Settings::verbose` gives `-v, --verbose`, and `Settings::help` gives `-h, --help`. Only these two members: a member of another class that happens to be called `verbose` has no short form.',
      '`flag` works for the members of any class, not only for those of `Settings`.',
    ],
    includes: ['<string>', '<string_view>'],
    given: String.raw`struct Settings {
  bool verbose = false;
  bool help = false;
  bool dry_run = false;
  int max_retries = 3;
  std::string log_file;
};
`,
    behind: '',
    start: String.raw`consteval std::string flag(std::meta::info member) {
  return "--";
}
`,
    shown: String.raw`static_assert(flag(^^Settings::max_retries) == "--max-retries");`,
    tests: [
      { name: 'a name of one word', code: String.raw`namespace t1 { struct Cut { int depth; }; }
static_assert(flag(^^t1::Cut::depth) == "--depth");` },
      { name: 'several underscores', code: String.raw`namespace t2 { struct Job { int max_retry_count; }; }
static_assert(flag(^^t2::Job::max_retry_count) == "--max-retry-count");
static_assert(flag(^^Settings::log_file) == "--log-file");
static_assert(flag(^^Settings::dry_run) == "--dry-run");` },
      { name: 'a digit in the name', code: String.raw`namespace t3 { struct Text { bool utf8_mode; int level2; }; }
static_assert(flag(^^t3::Text::utf8_mode) == "--utf8-mode");
static_assert(flag(^^t3::Text::level2) == "--level2");` },
      { name: 'an underscore at the end', code: String.raw`namespace t4 { struct Print { int default_; bool class_name_; }; }
static_assert(flag(^^t4::Print::default_) == "--default");
static_assert(flag(^^t4::Print::class_name_) == "--class-name");` },
      { name: 'the two short forms', code: String.raw`static_assert(flag(^^Settings::verbose) == "-v, --verbose");
static_assert(flag(^^Settings::help) == "-h, --help");` },
      { name: 'a member called verbose in another class', code: String.raw`namespace t6 { struct Other { bool verbose; bool help; }; }
static_assert(flag(^^t6::Other::verbose) == "--verbose");
static_assert(flag(^^t6::Other::help) == "--help");` },
    ],
    uses: ['identifier_of'],
    solution: String.raw`consteval std::string flag(std::meta::info member) {
  std::string_view name = identifier_of(member);
  while (name.ends_with('_')) name.remove_suffix(1);
  std::string out = "--";
  for (char c : name) out += c == '_' ? '-' : c;
  if (member == ^^Settings::verbose) return "-v, " + out;
  if (member == ^^Settings::help) return "-h, " + out;
  return out;
}
`,
    wrong: [
      { why: 'the underscores stay', fails: ['the test you can see', 'several underscores', 'a digit in the name', 'an underscore at the end'], code: String.raw`consteval std::string flag(std::meta::info member) {
  std::string out = "--" + std::string(identifier_of(member));
  if (member == ^^Settings::verbose) return "-v, " + out;
  if (member == ^^Settings::help) return "-h, " + out;
  return out;
}
` },
      { why: 'the underscore at the end becomes a hyphen', fails: ['an underscore at the end'], code: String.raw`consteval std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : identifier_of(member)) out += c == '_' ? '-' : c;
  if (member == ^^Settings::verbose) return "-v, " + out;
  if (member == ^^Settings::help) return "-h, " + out;
  return out;
}
` },
      { why: 'the short form by the name, not by the member', fails: ['a member called verbose in another class'], code: String.raw`consteval std::string flag(std::meta::info member) {
  std::string_view name = identifier_of(member);
  while (name.ends_with('_')) name.remove_suffix(1);
  std::string out = "--";
  for (char c : name) out += c == '_' ? '-' : c;
  if (name == "verbose") return "-v, " + out;
  if (name == "help") return "-h, " + out;
  return out;
}
` },
      { why: 'no short forms', fails: ['the two short forms'], code: String.raw`consteval std::string flag(std::meta::info member) {
  std::string_view name = identifier_of(member);
  while (name.ends_with('_')) name.remove_suffix(1);
  std::string out = "--";
  for (char c : name) out += c == '_' ? '-' : c;
  return out;
}
` },
    ],
  },

  {
    id: 'log-book', after: 20, title: 'The log book', short: 'Log book', job: 'A log line for any class', thing: 'book',
    task: [
      'When something goes wrong in the workshop, the log should say what the thing looked like. Write `to_text` for any class and any enum, so that nobody has to write a printing function for each type again.',
      '- A class is written as its name, then its data members in braces: `Plank{length=2, width=1, wood=pine}`. A class without data members is `Empty{}`.',
      '- A value of an enum is written as the name of its enumerator. A value that has no name is written as its number.',
      'For `int`, `bool` and `std::string` the workshop gives you `to_text`. A member can itself be a class or an enum.',
    ],
    includes: ['<string>', '<string_view>', '<charconv>', '<type_traits>'],
    given: String.raw`// Given by the workshop:
constexpr std::string to_text(int value);                  // 42
constexpr std::string to_text(bool value);                 // true
constexpr std::string to_text(const std::string& value);   // "oak", with the quotes
${CTX}

enum class Wood { oak, pine, beech };
struct Plank { int length; int width; Wood wood; };
`,
    behind: String.raw`constexpr std::string to_text(int value) { char b[16]; auto r = std::to_chars(b, b + 16, value); return std::string(b, r.ptr); }
constexpr std::string to_text(bool value) { return value ? "true" : "false"; }
constexpr std::string to_text(const std::string& value) { return '"' + value + '"'; }`,
    start: String.raw`template <class T> constexpr std::string to_text(const T& value) {
  return "";
}
`,
    shown: String.raw`static_assert(to_text(Plank{2, 1, Wood::pine}) == "Plank{length=2, width=1, wood=pine}");`,
    tests: [
      { name: 'a class without data members', code: String.raw`struct Empty {};
static_assert(to_text(Empty{}) == "Empty{}");` },
      { name: 'a class with one member', code: String.raw`struct Nail { int length; };
static_assert(to_text(Nail{-40}) == "Nail{length=-40}");` },
      { name: 'a text and a bool as members', code: String.raw`struct Tag { std::string label; bool sold; };
static_assert(to_text(Tag{"A7", true}) == "Tag{label=\"A7\", sold=true}");` },
      { name: 'a class inside a class', code: String.raw`struct Label { std::string text; bool sold; };
struct Shelf { Label label; Plank board; int count; };
static_assert(to_text(Shelf{{"B2", false}, {9, 3, Wood::oak}, 4}) == "Shelf{label=Label{text=\"B2\", sold=false}, board=Plank{length=9, width=3, wood=oak}, count=4}");` },
      { name: 'an enum value on its own', code: String.raw`static_assert(to_text(Wood::oak) == "oak");
static_assert(to_text(Wood::beech) == "beech");` },
      { name: 'an enum whose numbers do not start at zero', code: String.raw`enum class Grade { rough = 10, fine = 20, finest = 30 };
static_assert(to_text(Grade::fine) == "fine");
static_assert(to_text(Grade::finest) == "finest");` },
      { name: 'an enum value that has no name', code: String.raw`static_assert(to_text(Wood(7)) == "7");` },
    ],
    uses: [],
    solution: String.raw`template <class T> constexpr std::string to_text(const T& value) {
  if constexpr (std::is_enum_v<T>) {
    template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^T)))
      if (value == [:e:]) return std::string(identifier_of(e));
    return to_text(static_cast<int>(value));
  } else {
    std::string out = std::string(identifier_of(^^T)) + "{";
    bool first = true;
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
      if (!first) out += ", ";
      first = false;
      out += std::string(identifier_of(m)) + "=" + to_text(value.[:m:]);
    }
    return out + "}";
  }
}
`,
    wrong: [
      { why: 'takes the number of an enum value as its place in the list', fails: ['an enum whose numbers do not start at zero', 'an enum value that has no name'], code: String.raw`template <class T> constexpr std::string to_text(const T& value) {
  if constexpr (std::is_enum_v<T>) {
    return std::string(identifier_of(enumerators_of(^^T)[static_cast<int>(value)]));
  } else {
    std::string out = std::string(identifier_of(^^T)) + "{";
    bool first = true;
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
      if (!first) out += ", ";
      first = false;
      out += std::string(identifier_of(m)) + "=" + to_text(value.[:m:]);
    }
    return out + "}";
  }
}
` },
      { why: 'a separator after every member, cut off at the end', fails: ['a class without data members'], code: String.raw`template <class T> constexpr std::string to_text(const T& value) {
  if constexpr (std::is_enum_v<T>) {
    template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^T)))
      if (value == [:e:]) return std::string(identifier_of(e));
    return to_text(static_cast<int>(value));
  } else {
    std::string out = std::string(identifier_of(^^T)) + "{";
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
      out += std::string(identifier_of(m)) + "=" + to_text(value.[:m:]) + ", ";
    out.resize(out.size() - 2);
    return out + "}";
  }
}
` },
    ],
  },

  {
    id: 'packing-station', after: 30, title: 'The packing station', short: 'Packing station', job: 'Serialization and deserialization', thing: 'crate',
    task: [
      'The workshop keeps its settings in text files: one `key=value` on each line. Write `save`, which turns an object of any class into such a text, and `load`, which turns the text back into an object.',
      '- `save` writes every data member, in the order of declaration. Every line ends with `\\n`.',
      '- `load` begins with `T{}` and sets every member that the text names. The lines can come in any order, and a member that the text does not name keeps its value.',
      '- If a key is not a member, or a value cannot be read, `load` returns `std::nullopt`.',
      'For `int`, `bool`, `std::string` and every enum the workshop gives you `write` and `read`: you do not have to turn a single value into text yourself. `entries` cuts a text into its lines, each one a key and a value.',
    ],
    includes: ['<string>', '<string_view>', '<optional>', '<vector>', '<charconv>', '<type_traits>'],
    given: String.raw`// Given by the workshop:
constexpr std::string write(int value);                           // 80
constexpr std::string write(bool value);                          // yes or no
constexpr std::string write(const std::string& value);            // the text as it is
constexpr bool read(std::string_view text, int& value);           // false if the text is no number
constexpr bool read(std::string_view text, bool& value);          // false if it is neither yes nor no
constexpr bool read(std::string_view text, std::string& value);
template <class E> requires std::is_enum_v<E> constexpr std::string write(E value);                  // the name of the enumerator
template <class E> requires std::is_enum_v<E> constexpr bool read(std::string_view text, E& value);  // false if no enumerator has that name
struct Entry { std::string_view key, value; };
constexpr std::vector<Entry> entries(std::string_view text);      // one Entry for each line
${CTX}

enum class Finish { raw, oiled, painted };
struct Shelf { std::string name; int width; bool fixed; Finish finish; };
`,
    behind: String.raw`constexpr std::string write(int value) { char b[16]; auto r = std::to_chars(b, b + 16, value); return std::string(b, r.ptr); }
constexpr std::string write(bool value) { return value ? "yes" : "no"; }
constexpr std::string write(const std::string& value) { return value; }
constexpr bool read(std::string_view text, int& value) { auto r = std::from_chars(text.data(), text.data() + text.size(), value); return r.ec == std::errc{} && r.ptr == text.data() + text.size(); }
constexpr bool read(std::string_view text, bool& value) { value = text == "yes"; return value || text == "no"; }
constexpr bool read(std::string_view text, std::string& value) { value = std::string(text); return true; }
template <class E> requires std::is_enum_v<E> constexpr std::string write(E value) {
  template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^E)))
    if (value == [:e:]) return std::string(identifier_of(e));
  return "";
}
template <class E> requires std::is_enum_v<E> constexpr bool read(std::string_view text, E& value) {
  template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^E)))
    if (text == identifier_of(e)) { value = [:e:]; return true; }
  return false;
}
constexpr std::vector<Entry> entries(std::string_view text) {
  std::vector<Entry> out;
  while (!text.empty()) {
    std::string_view line = text.substr(0, text.find('\n'));
    text.remove_prefix(line.size() < text.size() ? line.size() + 1 : text.size());
    std::size_t eq = line.find('=');
    if (eq == std::string_view::npos) out.push_back({line, {}}); else out.push_back({line.substr(0, eq), line.substr(eq + 1)});
  }
  return out;
}`,
    start: String.raw`template <class T> constexpr std::string save(const T& object) {
  return "";
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  return std::nullopt;
}
`,
    shown: String.raw`static_assert(save(Shelf{"wall shelf", 80, true, Finish::oiled}) == "name=wall shelf\nwidth=80\nfixed=yes\nfinish=oiled\n");
static_assert(load<Shelf>("width=80\nfinish=oiled\n").has_value());
static_assert(load<Shelf>("width=80\nfinish=oiled\n")->width == 80);`,
    tests: [
      { name: 'save: a class without data members', code: String.raw`struct Empty {};
static_assert(save(Empty{}) == "");` },
      { name: 'save: every enumerator by its name', code: String.raw`static_assert(save(Shelf{"", 0, false, Finish::raw}) == "name=\nwidth=0\nfixed=no\nfinish=raw\n");
static_assert(save(Shelf{"x", -3, false, Finish::painted}) == "name=x\nwidth=-3\nfixed=no\nfinish=painted\n");` },
      { name: 'load: the lines in another order', code: String.raw`constexpr bool other_order() {
  std::optional<Shelf> s = load<Shelf>("finish=painted\nfixed=yes\nwidth=45\nname=corner shelf\n");
  return s && s->name == "corner shelf" && s->width == 45 && s->fixed && s->finish == Finish::painted;
}
static_assert(other_order());` },
      { name: 'load: an empty text gives T{}', code: String.raw`struct Saw { int teeth = 24; Finish finish = Finish::oiled; bool sharp = true; };
constexpr bool empty_text() {
  std::optional<Saw> s = load<Saw>("");
  return s && s->teeth == 24 && s->finish == Finish::oiled && s->sharp;
}
static_assert(empty_text());` },
      { name: 'load: a member that the text does not name keeps its value', code: String.raw`struct Drill { int speed = 900; Finish finish = Finish::painted; bool cordless = true; };
constexpr bool keeps() {
  std::optional<Drill> d = load<Drill>("finish=raw\n");
  return d && d->speed == 900 && d->finish == Finish::raw && d->cordless;
}
static_assert(keeps());` },
      { name: 'load: a key that is no member', code: String.raw`static_assert(!load<Shelf>("width=80\ncolour=red\n"));
static_assert(!load<Shelf>("Width=80\n"));` },
      { name: 'load: the name of an enumerator that does not exist', code: String.raw`static_assert(!load<Shelf>("finish=glossy\n"));
static_assert(!load<Shelf>("finish=\n"));` },
      { name: 'load: a number that is no number', code: String.raw`static_assert(!load<Shelf>("width=wide\n"));
static_assert(!load<Shelf>("name=ok\nfixed=maybe\n"));` },
      { name: 'round trip: load what save wrote', code: String.raw`enum class Glue { none, white, epoxy };
struct Joint { Glue glue; int dowels; std::string note; bool tested; };
constexpr bool round_trip() {
  Joint joint{Glue::epoxy, 3, "a=b, twice", true};
  std::optional<Joint> back = load<Joint>(save(joint));
  return back && back->glue == Glue::epoxy && back->dowels == 3 && back->note == "a=b, twice" && back->tested && save(*back) == save(joint);
}
static_assert(round_trip());` },
    ],
    uses: [],
    solution: String.raw`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]) + "\n";
  return out;
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  T object{};
  for (Entry entry : entries(text)) {
    bool known = false;
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
      if (entry.key == identifier_of(m)) {
        if (!read(entry.value, object.[:m:])) return std::nullopt;
        known = true;
      }
    if (!known) return std::nullopt;
  }
  return object;
}
`,
    wrong: [
      { why: 'load skips what it does not know', fails: ['load: a key that is no member'], code: String.raw`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]) + "\n";
  return out;
}
template <class T> constexpr std::optional<T> load(std::string_view text) {
  T object{};
  for (Entry entry : entries(text))
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
      if (entry.key == identifier_of(m) && !read(entry.value, object.[:m:])) return std::nullopt;
  return object;
}
` },
      { why: 'load does not look at whether a value could be read', fails: ['load: the name of an enumerator that does not exist', 'load: a number that is no number'], code: String.raw`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]) + "\n";
  return out;
}
template <class T> constexpr std::optional<T> load(std::string_view text) {
  T object{};
  for (Entry entry : entries(text)) {
    bool known = false;
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
      if (entry.key == identifier_of(m)) { read(entry.value, object.[:m:]); known = true; }
    if (!known) return std::nullopt;
  }
  return object;
}
` },
      { why: 'save without the line break after the last line', fails: ['the test you can see', 'save: every enumerator by its name'], code: String.raw`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    out += (out.empty() ? "" : "\n") + std::string(identifier_of(m)) + "=" + write(object.[:m:]);
  return out;
}
template <class T> constexpr std::optional<T> load(std::string_view text) {
  T object{};
  for (Entry entry : entries(text)) {
    bool known = false;
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
      if (entry.key == identifier_of(m)) {
        if (!read(entry.value, object.[:m:])) return std::nullopt;
        known = true;
      }
    if (!known) return std::nullopt;
  }
  return object;
}
` },
    ],
  },

  {
    id: 'switchboard', after: 40, title: 'The switchboard', short: 'Switchboard', job: 'A command dispatcher', thing: 'board',
    task: [
      'The machines of the workshop are driven by commands that arrive as text: from a script, from a command line, over the network. Write `dispatch`: it calls the member function of `target` whose name is `command`, hands it `argument`, and returns what the function returns.',
      '- A command is a public member function that takes exactly one `int` and returns `int`.',
      '- Nothing else is a command: no private function, no function with other parameters or another return type, no constructor.',
      '- For a name that is not a command, `dispatch` returns `std::nullopt` and calls nothing.',
      'A trap of the language: `^^int && more` is read as the type `int&&`. Write `(^^int)` where an `&&` follows.',
    ],
    includes: ['<string>', '<string_view>', '<optional>', '<vector>'],
    given: String.raw`struct Lathe {
  int speed = 0;
  bool running = false;
  constexpr int start(int rpm) { running = true; speed = rpm; return speed; }
  constexpr int faster(int by) { speed += by; return speed; }
  constexpr int stop(int) { running = false; speed = 0; return 0; }
  constexpr void oil() {}
  constexpr int scale(double factor) { speed = int(speed * factor); return speed; }
  constexpr int status() const { return speed; }
 private:
  constexpr int overdrive(int rpm) { speed = 10 * rpm; return speed; }
};
`,
    behind: '',
    start: String.raw`template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  return std::nullopt;
}
`,
    shown: String.raw`constexpr int session() {
  Lathe lathe;
  dispatch(lathe, "start", 300);
  dispatch(lathe, "faster", 50);
  return lathe.speed;
}
static_assert(session() == 350);`,
    tests: [
      { name: 'what the command returns is returned', code: String.raw`constexpr bool returns() {
  Lathe lathe;
  return dispatch(lathe, "start", 300) == 300 && dispatch(lathe, "faster", 20) == 320 && dispatch(lathe, "stop", 0) == 0 && !lathe.running;
}
static_assert(returns());` },
      { name: 'a name that no function has', code: String.raw`constexpr bool unknown() {
  Lathe lathe;
  return !dispatch(lathe, "explode", 1) && !dispatch(lathe, "", 1) && !dispatch(lathe, "speed", 1) && lathe.speed == 0;
}
static_assert(unknown());` },
      { name: 'a private function is no command', code: String.raw`constexpr bool private_one() {
  Lathe lathe;
  return !dispatch(lathe, "overdrive", 5) && lathe.speed == 0;
}
static_assert(private_one());` },
      { name: 'a function without parameters is no command', code: String.raw`constexpr bool no_parameters() {
  Lathe lathe;
  return !dispatch(lathe, "oil", 0) && !dispatch(lathe, "status", 0);
}
static_assert(no_parameters());` },
      { name: 'a function that takes a double is no command', code: String.raw`constexpr bool takes_double() {
  Lathe lathe;
  dispatch(lathe, "start", 100);
  return !dispatch(lathe, "scale", 2) && lathe.speed == 100;
}
static_assert(takes_double());` },
      { name: 'a function that does not return int is no command', code: String.raw`struct Press {
  int force = 0;
  constexpr bool lock(int) { force = -1; return true; }
  constexpr void push(int by) { force += by; }
  constexpr int pull(int by) { force -= by; return force; }
};
constexpr bool other_result() {
  Press press;
  return !dispatch(press, "lock", 1) && !dispatch(press, "push", 4) && press.force == 0 && dispatch(press, "pull", 3) == -3;
}
static_assert(other_result());` },
      { name: 'a class with a constructor', code: String.raw`struct Saw {
  int teeth;
  constexpr Saw(int t) : teeth(t) {}
  constexpr int sharpen(int by) { return teeth += by; }
  constexpr int count(int) const { return teeth; }
};
constexpr bool with_constructor() {
  Saw saw(10);
  return dispatch(saw, "sharpen", 2) == 12 && dispatch(saw, "count", 0) == 12 && !dispatch(saw, "Saw", 3) && saw.teeth == 12;
}
static_assert(with_constructor());` },
      { name: 'a class without any function', code: String.raw`struct Nothing { int value = 1; };
constexpr bool nothing() {
  Nothing n;
  return !dispatch(n, "value", 1) && !dispatch(n, "anything", 1);
}
static_assert(nothing());` },
    ],
    uses: [],
    solution: String.raw`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m)
        && parameters_of(m).size() == 1 && type_of(parameters_of(m)[0]) == (^^int) && return_type_of(m) == ^^int)
      out.push_back(m);
  return out;
}

template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}
`,
    wrong: [
      { why: 'private functions too', fails: ['the test you can see', 'a private function is no command'], code: String.raw`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unchecked()))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m)
        && parameters_of(m).size() == 1 && type_of(parameters_of(m)[0]) == (^^int) && return_type_of(m) == ^^int)
      out.push_back(m);
  return out;
}
template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}
` },
      { why: 'any one parameter that an int can be given to', fails: ['a function that takes a double is no command'], code: String.raw`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m)
        && parameters_of(m).size() == 1 && return_type_of(m) == ^^int)
      out.push_back(m);
  return out;
}
template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}
` },
    ],
  },

  {
    id: 'filing-cabinet', after: 50, title: 'The filing cabinet', short: 'Filing cabinet', job: 'A database table', thing: 'cabinet',
    task: [
      'The stock of the workshop goes into a database. Write `create_table`: for any class it builds the SQL statement that creates the matching table. Then the class and its table can never drift apart.',
      '- Every data member is a column: its name, a space, its SQL type. The columns are separated by `, `. `sql_type` gives the SQL type for the type of a member.',
      '- `[[=primary_key{}]]` on a member adds ` PRIMARY KEY` to its column.',
      '- `[[=column{"..."}]]` gives the column another name than the member has.',
      '- `[[=transient{}]]` leaves the member out of the table.',
      '- `[[=table{"..."}]]` on the class gives the table another name than the class has.',
      'More than one primary key is a mistake in the class: then `create_table` throws. Any exception will do.',
    ],
    includes: ['<string>', '<string_view>', '<stdexcept>', '<vector>'],
    given: String.raw`// Given by the workshop:
consteval std::string_view sql_type(std::meta::info type);   // ^^int: INTEGER, ^^double: REAL, ^^std::string: TEXT
struct table { char name[24]; };
struct column { char name[24]; };
struct primary_key {};
struct transient {};

struct [[=table{"planks"}]] Plank {
  [[=primary_key{}]] int id;
  double length;
  [[=column{"wood_kind"}]] std::string wood;
  [[=transient{}]] bool selected;
  bool sold;
};
`,
    behind: String.raw`consteval std::string_view sql_type(std::meta::info type) {
  type = dealias(type);
  if (type == ^^int || type == ^^bool) return "INTEGER";
  if (type == ^^double) return "REAL";
  if (type == dealias(^^std::string)) return "TEXT";
  throw std::invalid_argument("sql_type: there is no SQL type for this type");
}`,
    start: String.raw`consteval std::string create_table(std::meta::info type) {
  return "";
}
`,
    shown: String.raw`static_assert(create_table(^^Plank) == "CREATE TABLE planks (id INTEGER PRIMARY KEY, length REAL, wood_kind TEXT, sold INTEGER)");`,
    tests: [
      { name: 'a class without any annotation', code: String.raw`struct Nail { int length; double weight; std::string head; };
static_assert(create_table(^^Nail) == "CREATE TABLE Nail (length INTEGER, weight REAL, head TEXT)");` },
      { name: 'a class with one column', code: String.raw`struct Hook { [[=primary_key{}]] int id; };
static_assert(create_table(^^Hook) == "CREATE TABLE Hook (id INTEGER PRIMARY KEY)");` },
      { name: 'a transient member in the first place', code: String.raw`struct Bolt { [[=transient{}]] bool dirty; int length; int thread; };
static_assert(create_table(^^Bolt) == "CREATE TABLE Bolt (length INTEGER, thread INTEGER)");` },
      { name: 'a transient member in the last place', code: String.raw`struct Screw { int length; std::string head; [[=transient{}]] int cached; };
static_assert(create_table(^^Screw) == "CREATE TABLE Screw (length INTEGER, head TEXT)");` },
      { name: 'a member with two annotations', code: String.raw`struct [[=table{"glue_pots"}]] Glue { [[=column{"pot"}, =primary_key{}]] int number; [[=primary_key{}, =transient{}]] int old_number; std::string kind; };
static_assert(create_table(^^Glue) == "CREATE TABLE glue_pots (pot INTEGER PRIMARY KEY, kind TEXT)");` },
      { name: 'an annotation of another kind changes nothing', code: String.raw`struct Unit { char symbol[4]; };
struct [[=7]] Board { [[=Unit{"mm"}]] int width; [[=42, =column{"len"}]] double length; };
static_assert(create_table(^^Board) == "CREATE TABLE Board (width INTEGER, len REAL)");` },
      { name: 'two primary keys: it throws', code: String.raw`struct Twice { [[=primary_key{}]] int a; std::string b; [[=primary_key{}]] int c; };
struct Once { int a; [[=primary_key{}]] int b; };
consteval bool throws(std::meta::info type) { try { (void)create_table(type); } catch (...) { return true; } return false; }
static_assert(throws(^^Twice));
static_assert(!throws(^^Once));` },
    ],
    uses: [],
    solution: String.raw`consteval bool marked(std::meta::info what, std::meta::info with) {
  return !annotations_of_with_type(what, with).empty();
}

consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += marked(type, ^^table) ? extract<table>(annotations_of_with_type(type, ^^table)[0]).name : identifier_of(type);
  sql += " (";
  int columns = 0, keys = 0;
  for (std::meta::info m : nonstatic_data_members_of(type, std::meta::access_context::unchecked())) {
    if (marked(m, ^^transient)) continue;
    if (columns++ > 0) sql += ", ";
    sql += marked(m, ^^column) ? extract<column>(annotations_of_with_type(m, ^^column)[0]).name : identifier_of(m);
    sql += " ";
    sql += sql_type(type_of(m));
    if (marked(m, ^^primary_key)) { sql += " PRIMARY KEY"; ++keys; }
  }
  if (keys > 1) throw std::logic_error("more than one primary key");
  return sql + ")";
}
`,
    wrong: [
      { why: 'no check for a second primary key', fails: ['two primary keys: it throws'], code: String.raw`consteval bool marked(std::meta::info what, std::meta::info with) { return !annotations_of_with_type(what, with).empty(); }
consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += marked(type, ^^table) ? extract<table>(annotations_of_with_type(type, ^^table)[0]).name : identifier_of(type);
  sql += " (";
  int columns = 0;
  for (std::meta::info m : nonstatic_data_members_of(type, std::meta::access_context::unchecked())) {
    if (marked(m, ^^transient)) continue;
    if (columns++ > 0) sql += ", ";
    sql += marked(m, ^^column) ? extract<column>(annotations_of_with_type(m, ^^column)[0]).name : identifier_of(m);
    sql += " ";
    sql += sql_type(type_of(m));
    if (marked(m, ^^primary_key)) sql += " PRIMARY KEY";
  }
  return sql + ")";
}
` },
      { why: 'the comma goes by the place of the member, not of the column', fails: ['a transient member in the first place'], code: String.raw`consteval bool marked(std::meta::info what, std::meta::info with) { return !annotations_of_with_type(what, with).empty(); }
consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += marked(type, ^^table) ? extract<table>(annotations_of_with_type(type, ^^table)[0]).name : identifier_of(type);
  sql += " (";
  int members = 0, keys = 0;
  for (std::meta::info m : nonstatic_data_members_of(type, std::meta::access_context::unchecked())) {
    if (members++ > 0 && !marked(m, ^^transient)) sql += ", ";
    if (marked(m, ^^transient)) continue;
    sql += marked(m, ^^column) ? extract<column>(annotations_of_with_type(m, ^^column)[0]).name : identifier_of(m);
    sql += " ";
    sql += sql_type(type_of(m));
    if (marked(m, ^^primary_key)) { sql += " PRIMARY KEY"; ++keys; }
  }
  if (keys > 1) throw std::logic_error("more than one primary key");
  return sql + ")";
}
` },
    ],
  },

  {
    id: 'test-rig', after: 60, title: 'The test rig', short: 'Test rig', job: 'A small test runner', thing: 'rig',
    task: [
      'Nobody wants to keep a list of all tests by hand: a test that is missing from the list is never run, and nobody notices. Write `run_tests`: it finds the tests of a namespace by itself, runs them, and reports the ones that fail.',
      '- A test is a function of the namespace whose name starts with `test_`, that takes no parameters and returns `bool`.',
      '- A test fails when it returns `false`, and also when it throws.',
      '- The report has one line for each failed test, in the order of declaration: the name, then ` failed, line `, then the line where the test is declared, then `\\n`.',
      '- If every test passes, the report is empty.',
      '`number` turns a line number into text.',
    ],
    includes: ['<string>', '<string_view>', '<vector>', '<charconv>'],
    given: String.raw`// Given by the workshop:
constexpr std::string number(unsigned value);   // 42 gives "42"

namespace saw_tests {
  constexpr int teeth = 24;
  constexpr bool test_has_teeth() { return teeth > 0; }
  constexpr bool test_is_sharp() { return teeth > 30; }
  constexpr bool sharp_enough(int limit) { return teeth > limit; }
  constexpr bool test_cuts_oak() { throw 1; }
  constexpr int test_count() { return 3; }
}
`,
    behind: String.raw`constexpr std::string number(unsigned value) { char b[16]; auto r = std::to_chars(b, b + 16, value); return std::string(b, r.ptr); }`,
    start: String.raw`template <std::meta::info Suite> constexpr std::string run_tests() {
  return "";
}
`,
    shown: String.raw`static_assert(run_tests<^^saw_tests>() == "test_is_sharp failed, line 7\ntest_cuts_oak failed, line 9\n");`,
    tests: [
      { name: 'a namespace in which every test passes', code: String.raw`namespace all_fine {
  constexpr bool test_one() { return true; }
  constexpr bool test_two() { return 1 + 1 == 2; }
}
static_assert(run_tests<^^all_fine>() == "");` },
      { name: 'an empty namespace', code: String.raw`namespace nothing_here {}
static_assert(run_tests<^^nothing_here>() == "");` },
      { name: 'only a name that starts with test_ makes a test', code: String.raw`namespace names {
  constexpr bool testing() { return false; }
  constexpr bool check_test_() { return false; }
  constexpr bool test_() { return false; }
}
static_assert(run_tests<^^names>() == "test_ failed, line " + number(source_location_of(^^names::test_).line()) + "\n");` },
      { name: 'a test_ function with a parameter is no test', code: String.raw`namespace with_parameter {
  constexpr bool test_limit(int limit) { return limit > 100; }
  constexpr bool test_fails() { return false; }
}
static_assert(run_tests<^^with_parameter>() == "test_fails failed, line " + number(source_location_of(^^with_parameter::test_fails).line()) + "\n");` },
      { name: 'a test_ function that does not return bool is no test', code: String.raw`namespace other_result {
  constexpr int test_number() { return 0; }
  constexpr void test_nothing() {}
  constexpr bool test_ok() { return true; }
}
static_assert(run_tests<^^other_result>() == "");` },
      { name: 'a namespace with an operator and a function template', code: String.raw`namespace with_operator {
  struct Length { int mm; };
  constexpr bool operator==(Length a, Length b) { return a.mm == b.mm; }
  template <class T> constexpr bool test_any() { return false; }
  constexpr bool test_equal() { return Length{3} == Length{4}; }
}
static_assert(run_tests<^^with_operator>() == "test_equal failed, line " + number(source_location_of(^^with_operator::test_equal).line()) + "\n");` },
      { name: 'the failed tests in the order of declaration', code: String.raw`namespace in_order {
  constexpr bool test_z() { return false; }
  constexpr bool test_m() { return true; }
  constexpr bool test_a() { return false; }
}
static_assert(run_tests<^^in_order>() == "test_z failed, line " + number(source_location_of(^^in_order::test_z).line()) + "\ntest_a failed, line " + number(source_location_of(^^in_order::test_a).line()) + "\n");` },
      { name: 'a test that throws', code: String.raw`namespace throwing {
  constexpr bool test_text() { throw "broken"; }
  constexpr bool test_fine() { return true; }
}
static_assert(run_tests<^^throwing>() == "test_text failed, line " + number(source_location_of(^^throwing::test_text).line()) + "\n");` },
    ],
    uses: [],
    solution: String.raw`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (is_function(m) && has_identifier(m) && identifier_of(m).starts_with("test_")
        && parameters_of(m).empty() && return_type_of(m) == ^^bool)
      out.push_back(m);
  return out;
}

template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  template for (constexpr std::meta::info test : std::define_static_array(tests_in(Suite))) {
    bool passed = false;
    try { passed = [:test:](); } catch (...) {}
    if (!passed)
      report += std::string(identifier_of(test)) + " failed, line " + number(source_location_of(test).line()) + "\n";
  }
  return report;
}
`,
    wrong: [
      { why: 'no has_identifier before identifier_of', fails: ['a namespace with an operator and a function template'], code: String.raw`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (is_function(m) && identifier_of(m).starts_with("test_") && parameters_of(m).empty() && return_type_of(m) == ^^bool)
      out.push_back(m);
  return out;
}
template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  template for (constexpr std::meta::info test : std::define_static_array(tests_in(Suite))) {
    bool passed = false;
    try { passed = [:test:](); } catch (...) {}
    if (!passed) report += std::string(identifier_of(test)) + " failed, line " + number(source_location_of(test).line()) + "\n";
  }
  return report;
}
` },
      { why: 'a test that throws is not caught', fails: ['the test you can see', 'a test that throws'], code: String.raw`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (is_function(m) && has_identifier(m) && identifier_of(m).starts_with("test_") && parameters_of(m).empty() && return_type_of(m) == ^^bool)
      out.push_back(m);
  return out;
}
template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  template for (constexpr std::meta::info test : std::define_static_array(tests_in(Suite)))
    if (![:test:]()) report += std::string(identifier_of(test)) + " failed, line " + number(source_location_of(test).line()) + "\n";
  return report;
}
` },
    ],
  },
];

// The texts above end with a line break, which is easier to write. None of them keeps it.
for (const p of PROJECTS) {
  for (const k of /** @type {const} */ (['given', 'start', 'solution'])) p[k] = p[k].replace(/\n$/, '');
  for (const w of p.wrong) w.code = w.code.replace(/\n$/, '');
}

/** @type {Map<string, Project>} */
export const PROJECT = new Map(PROJECTS.map((p) => [p.id, p]));

/** Whether a project is open to somebody with so many tools. @param {Project} project @param {number} tools */
export const isOpen = (project, tools) => tools >= project.after;

/**
 * What the room shows of a project.
 * @param {Project} project
 * @param {number} tools how many tools Theo has
 * @param {{ code: string, done: number | null } | undefined} kept what is saved of it
 * @returns {'locked' | 'new' | 'begun' | 'done'}
 */
export function stateOf(project, tools, kept) {
  if (kept?.done) return 'done';
  if (!isOpen(project, tools)) return 'locked';
  return kept && kept.code !== project.start ? 'begun' : 'new';
}

// ------------------------------------------------------------ for the compiler

/** The tests that cannot be seen start at this line of the source text, each one so many lines after the one before. */
export const TEST_BASE = 10000, TEST_STEP = 1000;
/** The name of the test that can be seen, in the list of results. */
export const SHOWN = 'the test you can see';

/**
 * The source text for the compiler. #line directives give every part its own
 * line numbers: the code that can be seen counts from 1, as on the screen;
 * what the workshop gives is "workshop.h"; test n that cannot be seen starts
 * at line TEST_BASE + n * TEST_STEP; the checks that ask what the code gave
 * (probe.js) stand from line PROBE_BASE. So a message of the compiler tells
 * by its line alone what it is about.
 * @param {Project} project
 * @param {string} code the player's part
 * @returns {{ source: string, given: number, lines: number }} given: lines of `given`; lines: lines of the player's part
 */
export function sourceFor(project, code) {
  const given = lineCount(project.given), lines = lineCount(code);
  const told = probes(project.shown.split('\n'));
  const parts = ['#include <meta>', ...project.includes.map((h) => `#include ${h}`), ...told.before, '#line 1 "puzzle.cpp"', project.given];
  if (project.behind) parts.push('#line 1 "workshop.h"', project.behind);
  parts.push(`#line ${given + 1} "puzzle.cpp"`, code, `#line ${given + lines + 1} "puzzle.cpp"`, project.shown);
  project.tests.forEach((t, i) => parts.push(`#line ${TEST_BASE + i * TEST_STEP} "puzzle.cpp"`, t.code));
  // Last, where it can change nothing above: the checks of the test that can be seen once more, to learn what the code gave.
  parts.push(...told.after);
  return { source: parts.join('\n') + '\n', given, lines };
}

/** How many lines a part takes on the screen: an empty last line counts, as it does in the editor. @param {string} text */
export const lineCount = (text) => text.split('\n').length;

/**
 * @typedef {{ file: string, line: number, kind: 'error' | 'note' | 'context' | 'warning' | 'header' | 'bullet', text: string }} Said
 * One line of what the compiler printed. context: "required from here" and the like; header: "In function ...";
 * bullet: an explanation below an error.
 */

/** @param {string} output @returns {Said[]} */
export function readOutput(output) {
  /** @type {Said[]} */
  const list = [];
  for (const raw of output.split('\n')) {
    let m = /^(.*?):(\d+):(\d+): (fatal error|error|note|warning|internal compiler error): (.*)$/.exec(raw);
    if (m) {
      const kind = m[4] === 'note' || m[4] === 'warning' ? m[4] : 'error';
      list.push({ file: m[1], line: Number(m[2]), kind, text: m[4] === 'internal compiler error' ? `internal compiler error: ${m[5]}` : m[5] });
    } else if ((m = /^(.*?):(\d+):(\d+):\s+(\S.*)$/.exec(raw))) list.push({ file: m[1], line: Number(m[2]), kind: 'context', text: m[4] });
    else if ((m = /^\s+\u2022 (.*)$/.exec(raw))) list.push({ file: '', line: 0, kind: 'bullet', text: m[1] });
    else if (/^[^\s:][^:]*: (In |At global scope)/.test(raw)) list.push({ file: '', line: 0, kind: 'header', text: raw });
    else if (/internal compiler error/.test(raw)) list.push({ file: '', line: 0, kind: 'error', text: raw.trim() });
  }
  return list;
}

/** The same as a sentence. @param {string} header */
export const madeFor = (header) => { const m = madeIn(header); return m ? `This was ${m}.` : ''; };

/**
 * @typedef {object} Judged
 * @property {boolean} passed                            everything compiles and every test holds
 * @property {{ headline: string, line: number | null, details: string[] } | null} broken
 *           the code does not compile by itself; then the tests say nothing. line: in the code as it is seen
 * @property {{ name: string, shown: boolean, ok: boolean, notes: string[] }[]} tests  the test that can be seen first
 * @property {string[]} missing                          what the code must contain and does not
 *
 * In details and notes a line that starts with HINT is not the compiler's: it says what to change.
 */

/** How a line starts that says what to change. */
export const HINT = '\u2192 ';
/** How many messages a test shows at most. A mistake in a template comes back for every type. */
const MOST = 4;

/**
 * One message of the compiler about the player's work.
 * @typedef {object} Note
 * @property {number} line     the line in the code as it is seen that it is about; 0 if none
 * @property {string} raw      the compiler's words
 * @property {string} expr     for a message from inside the library: the expression of the player's that led there
 * @property {string} inst     what the template was being made for, '' if none
 * @property {string[]} notes  the compiler's notes below it
 * @property {string[]} bullets what the compiler explains below it, as far as it helps
 * @property {boolean} inCode  whether it is about a line of the player's own code
 * @property {boolean} viaTest whether it is from inside the library, reached from the test that can be seen and not from the player's code
 */

/**
 * Reads what the compiler said about a project.
 * @param {Project} project
 * @param {string} code the player's part
 * @param {string} output
 * @param {number} exitCode
 * @returns {Judged}
 */
export function judge(project, code, output, exitCode) {
  const given = lineCount(project.given), lines = lineCount(code);
  const codeLines = code.split('\n');
  const NONE = -1, PROBE = -2;
  /** Which test a line belongs to: 0 the one that can be seen, 1.. the others; PROBE: the question what the code gave. @param {Said} s */
  const testOf = (s) => (s.file !== 'puzzle.cpp' ? NONE : s.line >= TEST_BASE ? 1 + Math.floor((s.line - TEST_BASE) / TEST_STEP) : s.line >= PROBE_BASE ? PROBE : s.line > given + lines ? 0 : NONE);
  /** A line that the player can see: of the given code, the player's own, or the test below. @param {Said} s */
  const seen = (s) => s.file === 'puzzle.cpp' && s.line < PROBE_BASE;

  /** @type {Map<number, Note[]>} */
  const failed = new Map();
  /** @type {Note[]} */
  const alone = [];
  /** What the code gave, by the line of the test that can be seen. @type {Map<number, string>} */
  const gave = new Map();
  /** Tests named since the last error, by "required from here" and the like. @type {number[]} */
  let context = [];
  /** The last place in what the player sees that the compiler named on the way to an error. @type {{ line: number, expr: string } | null} */
  let spot = null;
  /** The test whose check could not be evaluated: what follows says why. */
  let open = NONE;
  /** The test that the block of messages was found to belong to. A second error of a block is not introduced again. */
  let block = NONE;
  /** What the template was being made for, in the block of messages that is being read. */
  let inst = '';
  /** The error before, for what the compiler adds below it. @type {Note | null} */
  let current = null;
  for (const s of readOutput(output)) {
    if (s.kind === 'header') { open = NONE; block = NONE; inst = madeIn(s.text); current = null; continue; }
    if (s.kind === 'warning') continue;
    if (s.kind === 'bullet') { if (current && bulletHelps(s.text) && current.bullets.length < 2) current.bullets.push(sentence(s.text)); continue; }
    if (s.kind === 'note') { if (current) current.notes.push(s.text); continue; }
    if (s.kind === 'context') {
      const t = testOf(s);
      if (t !== NONE) context.push(t);
      if (seen(s) && s.line > given) { const m = /^in 'constexpr' expansion of '(.*)'$/.exec(s.text); spot = { line: s.line, expr: m ? tidyExpr(m[1]) : '' }; }
      continue;
    }
    const own = testOf(s);
    // The end of the file, reached inside something that was never closed: that is no matter of a test.
    const unclosed = /at end of input|unterminated/.test(s.text);
    const test = unclosed ? NONE : own !== NONE ? own : context.length ? context[context.length - 1] : open !== NONE ? open : block;
    // An error in the player's code that a test led to: what follows in the same block belongs to that test too.
    block = own === NONE && test !== NONE ? test : NONE;
    const via = spot;
    context = [];
    spot = null;
    current = null;
    const nextOpen = own !== NONE && /^non-constant condition/.test(s.text) ? own : own !== NONE ? NONE : open;
    if (test === PROBE) {
      const m = own === PROBE ? readProbe(s.text) : null;
      if (m) gave.set(given + lines + 1 + (s.line - PROBE_BASE), m.right ? `${m.left}, and the test asks for ${m.right}` : m.left);
      open = nextOpen;
      continue;
    }
    // Where it is for the player: the line itself, or for a message from inside the library the line that led there.
    const line = seen(s) ? s.line : own === NONE && via ? via.line : 0;
    const inCode = line > given && line <= given + lines;
    /** @type {Note} */
    const note = { line, raw: s.text, expr: seen(s) ? '' : via?.expr ?? '', inst: own === NONE && (inCode || !line) ? inst : '', notes: [], bullets: [], inCode, viaTest: !seen(s) && !!line && !inCode };
    // A message at a line of a test ends what the compiler said about one template.
    if (own !== NONE) inst = '';
    if (test === NONE) { alone.push(note); current = note; open = NONE; continue; }
    const list = failed.get(test) ?? [];
    failed.set(test, list);
    // What the player may read of it: all about the test that can be seen and about the player's own
    // code; of a test that cannot be seen, only what was thrown, never its text.
    const mine = own === NONE || test === 0;
    const told = mine ? !/^non-constant condition for static assertion$/.test(s.text) : /^uncaught exception/.test(s.text);
    if (told) {
      if (!mine) note.line = 0;
      list.push(note);
      if (mine) current = note;
    }
    open = nextOpen;
  }

  // ---- what the player reads
  /** A hint is given once: it is the same explanation each time. @type {Set<string>} */
  const hinted = new Set();
  /** What was said under a test before, word for word and by its kind. @type {Set<string>} */
  const saidBefore = new Set(), kindBefore = new Set(), kindAnywhere = new Set();
  /** @param {Note} n */
  const textOf = (n) => {
    const value = /^static assertion failed$/.test(n.raw) ? gave.get(n.line) : undefined;
    const body = /^static assertion failed$/.test(n.raw) ? `This check does not hold.${value === undefined ? '' : ` Your code gave ${value}.`}`
      : n.viaTest ? `This check could not be computed. ${plain(n.raw, n.expr, false)}` : plain(n.raw, n.expr);
    return `${n.line ? `line ${n.line}: ` : ''}${[body, ...n.bullets].join(' ')}${n.inst ? ` This was ${n.inst}.` : ''}`;
  };
  /** @param {Note} n */
  const hintOf = (n) => {
    const h = hintFor(n.raw, { code: n.inCode ? codeLines[n.line - given - 1] : '', all: code, notes: n.notes, project: true });
    // The same explanation with another name in front is the same explanation.
    const kind = h.replace(/^\w+ runs only/, 'runs only');
    if (!h || hinted.has(kind)) return [];
    hinted.add(kind);
    return [HINT + h];
  };
  /** What a message is, whatever it names: to tell that two say the same of different things. @param {Note} n */
  const kindOf = (n) => tidy(n.raw).replace(/'[^']*'/g, "''");
  /**
   * Whether a message only follows from another one: by its words, or because it is about a variable of a
   * test, which the player's code does not have, or because the same line already has its real cause.
   * @param {Note} n @param {Note[]} notes
   */
  const minor = (n, notes) => {
    if (follows(n.raw)) return true;
    const v = /^the value of '(\w+)' is not usable in a constant expression/.exec(n.raw);
    if (!v) return false;
    if (!/^__/.test(v[1]) && !new RegExp(`\\b${v[1]}\\b`).test(code)) return true;
    return notes.some((o) => o !== n && o.line === n.line && /^call to consteval function/.test(o.raw));
  };
  /** Without the messages that only follow from another one. @param {Note[]} notes */
  const weighty = (notes) => { const w = notes.filter((n) => !minor(n, notes)); return w.length ? w : notes.slice(0, 1); };
  /** @param {Note[]} notes @returns {string[]} */
  const say = (notes) => {
    /** @type {string[]} */
    const out = [];
    const here = new Set(), again = new Set();
    let same = false, more = 0, count = 0;
    for (const n of weighty(notes)) {
      const full = textOf(n), kind = `${n.line}|${kindOf(n)}`;
      if (here.has(full)) continue;
      here.add(full);
      // Of a test that cannot be seen the line is not told: there the same words are the same message.
      if (saidBefore.has(full) || kindBefore.has(kind) || !n.line && kindAnywhere.has(n.raw)) { same = true; if (n.inst && !saidBefore.has(full)) again.add(n.inst); continue; }
      if (count >= MOST) { more++; continue; }
      count++;
      out.push(full, ...hintOf(n));
    }
    for (const n of weighty(notes)) { saidBefore.add(textOf(n)); kindBefore.add(`${n.line}|${kindOf(n)}`); kindAnywhere.add(n.raw); }
    if (same) out.push(again.size ? `The same as above, ${[...again].slice(0, 3).join(', and ')}.` : 'The same as above.');
    if (more) out.push(`And ${more} more ${more === 1 ? 'message' : 'messages'} of the compiler.`);
    return out;
  };

  const flat = code.replace(/\s+/g, '');
  const missing = project.uses.filter((u) => !flat.includes(u.replace(/\s+/g, '')));
  /** @type {Judged['broken']} */
  let broken = null;
  if (alone.length) {
    const main = weighty(alone);
    const first = main.find((n) => n.inCode) ?? main[0];
    // The rest: each kind of message once. A mistake in one line often brings the same complaint several times.
    const kinds = new Set([kindOf(first)]);
    const rest = main.filter((n) => n !== first && !kinds.has(kindOf(n)) && !!kinds.add(kindOf(n))).slice(0, 5);
    broken = {
      headline: `${plain(first.raw, first.expr)}${first.inst ? ` This was ${first.inst}.` : ''}`, line: first.line || null,
      details: [...hintOf(first), ...rest.flatMap((n) => [`${n.line ? `line ${n.line}: ` : 'elsewhere: '}${plain(n.raw, n.expr)}`, ...hintOf(n)])],
    };
  } else if (exitCode !== 0 && failed.size === 0) {
    broken = { headline: 'The compiler stopped without saying why.', line: null, details: output.trim().split('\n').slice(0, 6) };
  }
  const tests = [SHOWN, ...project.tests.map((t) => t.name)].map((name, i) => ({ name, shown: i === 0, ok: !failed.has(i), notes: say(failed.get(i) ?? []) }));
  return { passed: exitCode === 0 && !broken && failed.size === 0 && missing.length === 0, broken, tests, missing };
}
