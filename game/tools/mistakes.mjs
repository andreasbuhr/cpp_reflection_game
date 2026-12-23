// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Wrong attempts, as a programmer who is fluent in C++17 would plausibly type
// them: for the projects of the project room and for a sample of the orders.
// game/tools/check-messages.mjs compiles each one and looks at what the game
// then says: `says` is what the player has to be told, to know what to change.
//
// Why this exists: the first report of "a bug of the compiler" (issue 1,
// 2026-12-23) was none. The game had not said enough to see the mistake.

const R = String.raw;

/** @typedef {{ project: string, name: string, code: string, says?: RegExp[], not?: RegExp[] }} ProjectMistake */

/** @type {ProjectMistake[]} */
export const PROJECT_MISTAKES = [
  // ---- the label maker (10 tools) ----------------------------------------
  { project: 'label-maker', name: 'a std::string from identifier_of, without saying so', code: R`consteval std::string flag(std::meta::info member) {
  std::string name = identifier_of(member);
  return "--" + name;
}` },
  { project: 'label-maker', name: 'a literal plus a string_view', code: R`consteval std::string flag(std::meta::info member) {
  return "--" + identifier_of(member);
}` },
  { project: 'label-maker', name: 'constexpr where consteval is needed', code: R`constexpr std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : identifier_of(member)) out += c == '_' ? '-' : c;
  return out;
}` },
  { project: 'label-maker', name: 'a name of the library misspelled', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : identifer_of(member)) out += c == '_' ? '-' : c;
  return out;
}` },
  { project: 'label-maker', name: 'writing into the string_view', code: R`consteval std::string flag(std::meta::info member) {
  std::string_view name = identifier_of(member);
  for (std::size_t i = 0; i < name.size(); ++i) if (name[i] == '_') name[i] = '-';
  return "--" + std::string(name);
}` },
  { project: 'label-maker', name: 'std:: forgotten', code: R`consteval std::string flag(std::meta::info member) {
  string out = "--";
  for (char c : identifier_of(member)) out += c == '_' ? '-' : c;
  return out;
}` },
  { project: 'label-maker', name: 'a semicolon is missing', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--"
  for (char c : identifier_of(member)) out += c == '_' ? '-' : c;
  return out;
}` },
  { project: 'label-maker', name: 'the closing brace is missing', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : identifier_of(member)) { out += c == '_' ? '-' : c;
  return out;
}` },
  { project: 'label-maker', name: 'a member named without its class', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : identifier_of(member)) out += c == '_' ? '-' : c;
  if (member == ^^verbose) return "-v, " + out;
  return out;
}` },
  { project: 'label-maker', name: 'a reflection asked like an object', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : member.name()) out += c == '_' ? '-' : c;
  return out;
}` },
  { project: 'label-maker', name: 'std::replace without its header', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--" + std::string(identifier_of(member));
  std::replace(out.begin(), out.end(), '_', '-');
  return out;
}` },
  { project: 'label-maker', name: 'one caret', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : identifier_of(member)) out += c == '_' ? '-' : c;
  if (member == ^Settings::verbose) return "-v, " + out;
  return out;
}` },
  { project: 'label-maker', name: 'a path without a return', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : identifier_of(member)) out += c == '_' ? '-' : c;
  if (member == ^^Settings::verbose) return "-v, " + out;
  if (member == ^^Settings::help) return "-h, " + out;
}` },
  { project: 'label-maker', name: 'the wrong text for the test that can be seen', code: R`consteval std::string flag(std::meta::info member) {
  return "--" + std::string(identifier_of(member));
}` },
  { project: 'label-maker', name: 'pop_back past the start', code: R`consteval std::string flag(std::meta::info member) {
  std::string out;
  for (char c : identifier_of(member)) out += c == '_' ? '-' : c;
  while (out.back() != 'x') out.pop_back();
  return "--" + out;
}` },
  { project: 'label-maker', name: 'the name of the parameter changed in one place only', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : identifier_of(m)) out += c == '_' ? '-' : c;
  return out;
}` },
  { project: 'label-maker', name: 'identifier_of of the type of the member', code: R`consteval std::string flag(std::meta::info member) {
  std::string out = "--";
  for (char c : identifier_of(type_of(member))) out += c == '_' ? '-' : c;
  return out;
}` },

  // ---- the log book (20 tools) -------------------------------------------
  { project: 'log-book', name: 'issue 1: the data members of whatever comes, also of an enum', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = std::string(identifier_of(^^T)) + "{";
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
    out += std::string(identifier_of(m)) + "=" + to_text(value.[:m:]) + ", ";
  }
  return out + "}";
}` },
  { project: 'log-book', name: 'a plain for loop, and a splice in it', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = std::string(identifier_of(^^T)) + "{";
  for (std::meta::info m : nonstatic_data_members_of(^^T, ctx)) {
    out += std::string(identifier_of(m)) + "=" + to_text(value.[:m:]) + ", ";
  }
  return out + "}";
}` },
  { project: 'log-book', name: 'template for over the vector itself', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = std::string(identifier_of(^^T)) + "{";
  template for (constexpr std::meta::info m : nonstatic_data_members_of(^^T, ctx)) {
    out += std::string(identifier_of(m)) + "=";
  }
  return out + "}";
}` },
  { project: 'log-book', name: 'template for without constexpr on its variable', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = std::string(identifier_of(^^T)) + "{";
  template for (auto m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
    out += std::string(identifier_of(m)) + "=" + to_text(value.[:m:]) + ", ";
  }
  return out + "}";
}` },
  { project: 'log-book', name: 'the access context forgotten', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = std::string(identifier_of(^^T)) + "{";
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T))) {
    out += std::string(identifier_of(m)) + "=";
  }
  return out + "}";
}` },
  { project: 'log-book', name: 'a string_view plus a literal', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = "";
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
    out += identifier_of(m) + "=";
  }
  return out;
}` },
  { project: 'log-book', name: 'if instead of if constexpr for the enum', code: R`template <class T> constexpr std::string to_text(const T& value) {
  if (std::is_enum_v<T>) {
    template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^T)))
      if (value == [:e:]) return std::string(identifier_of(e));
    return to_text(static_cast<int>(value));
  }
  std::string out = std::string(identifier_of(^^T)) + "{";
  bool first = true;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
    if (!first) out += ", ";
    first = false;
    out += std::string(identifier_of(m)) + "=" + to_text(value.[:m:]);
  }
  return out + "}";
}` },
  { project: 'log-book', name: 'the string_view returned as a std::string', code: R`template <class T> constexpr std::string to_text(const T& value) {
  if constexpr (std::is_enum_v<T>) {
    template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^T)))
      if (value == [:e:]) return identifier_of(e);
    return to_text(static_cast<int>(value));
  } else {
    return "";
  }
}` },
  { project: 'log-book', name: 'the member by the name of the loop variable', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = std::string(identifier_of(^^T)) + "{";
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
    out += std::string(identifier_of(m)) + "=" + to_text(value.m) + ", ";
  }
  return out + "}";
}` },
  { project: 'log-book', name: 'a colon of the splice is missing', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = std::string(identifier_of(^^T)) + "{";
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
    out += std::string(identifier_of(m)) + "=" + to_text(value.[:m]) + ", ";
  }
  return out + "}";
}` },
  { project: 'log-book', name: 'the type itself where its reflection is needed', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = std::string(identifier_of(T)) + "{";
  return out + "}";
}` },
  { project: 'log-book', name: 'an enum value that has no name: nothing is returned', code: R`template <class T> constexpr std::string to_text(const T& value) {
  if constexpr (std::is_enum_v<T>) {
    template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^T)))
      if (value == [:e:]) return std::string(identifier_of(e));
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
}` },
  { project: 'log-book', name: 'an enum value that has no name: the function calls itself for ever', code: R`template <class T> constexpr std::string to_text(const T& value) {
  if constexpr (std::is_enum_v<T>) {
    template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^T)))
      if (value == [:e:]) return std::string(identifier_of(e));
    return to_text(value);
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
}` },
  { project: 'log-book', name: 'a comma too many, in the test that can be seen', code: R`template <class T> constexpr std::string to_text(const T& value) {
  if constexpr (std::is_enum_v<T>) {
    template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^T)))
      if (value == [:e:]) return std::string(identifier_of(e));
    return to_text(static_cast<int>(value));
  } else {
    std::string out = std::string(identifier_of(^^T)) + "{";
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
      out += std::string(identifier_of(m)) + "=" + to_text(value.[:m:]) + ", ";
    }
    return out + "}";
  }
}` },
  { project: 'log-book', name: 'the members kept in a constexpr variable', code: R`template <class T> constexpr std::string to_text(const T& value) {
  constexpr auto members = nonstatic_data_members_of(^^T, ctx);
  std::string out = std::string(identifier_of(^^T)) + "{";
  template for (constexpr std::meta::info m : members) {
    out += std::string(identifier_of(m)) + "=" + to_text(value.[:m:]) + ", ";
  }
  return out + "}";
}` },
  { project: 'log-book', name: 'the enumerators compared without a splice', code: R`template <class T> constexpr std::string to_text(const T& value) {
  if constexpr (std::is_enum_v<T>) {
    template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^T)))
      if (value == e) return std::string(identifier_of(e));
    return to_text(static_cast<int>(value));
  } else {
    return "";
  }
}` },
  { project: 'log-book', name: 'access_context without its namespace', code: R`template <class T> constexpr std::string to_text(const T& value) {
  std::string out = std::string(identifier_of(^^T)) + "{";
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, access_context::unchecked()))) {
    out += std::string(identifier_of(m)) + "=";
  }
  return out + "}";
}` },

  // ---- the packing station (30 tools) ------------------------------------
  { project: 'packing-station', name: 'the text assigned to the member directly', code: R`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]) + "\n";
  return out;
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  T object{};
  for (Entry entry : entries(text)) {
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
      if (entry.key == identifier_of(m)) object.[:m:] = entry.value;
  }
  return object;
}` },
  { project: 'packing-station', name: 'a plain loop over the members in load', code: R`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]) + "\n";
  return out;
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  T object{};
  for (Entry entry : entries(text)) {
    for (std::meta::info m : nonstatic_data_members_of(^^T, ctx))
      if (entry.key == identifier_of(m)) read(entry.value, object.[:m:]);
  }
  return object;
}` },
  { project: 'packing-station', name: 'template for over the entries', code: R`template <class T> constexpr std::string save(const T& object) {
  return "";
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  T object{};
  template for (Entry entry : entries(text)) {
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
      if (entry.key == identifier_of(m)) read(entry.value, object.[:m:]);
  }
  return object;
}` },
  { project: 'packing-station', name: 'the members in a constexpr variable of the function', code: R`template <class T> constexpr std::string save(const T& object) {
  constexpr auto members = nonstatic_data_members_of(^^T, ctx);
  std::string out;
  template for (constexpr std::meta::info m : members)
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]) + "\n";
  return out;
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  return std::nullopt;
}` },
  { project: 'packing-station', name: 'by the type of the member, with if and std::stoi', code: R`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]) + "\n";
  return out;
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  T object{};
  for (Entry entry : entries(text)) {
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
      if (entry.key == identifier_of(m)) {
        if (type_of(m) == ^^int) object.[:m:] = std::stoi(std::string(entry.value));
        else read(entry.value, object.[:m:]);
      }
  }
  return object;
}` },
  { project: 'packing-station', name: 'the line break after the last line is missing', code: R`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx))) {
    if (!out.empty()) out += "\n";
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]);
  }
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
}` },
  { project: 'packing-station', name: 'save writes the member itself, not its text', code: R`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    out += std::string(identifier_of(m)) + "=" + object.[:m:] + "\n";
  return out;
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  return std::nullopt;
}` },
  { project: 'packing-station', name: 'load returns the object where it has an optional to return', code: R`template <class T> constexpr std::string save(const T& object) {
  return "";
}

template <class T> constexpr T load(std::string_view text) {
  T object{};
  return object;
}` },
  { project: 'packing-station', name: 'text.split, which does not exist', code: R`template <class T> constexpr std::string save(const T& object) {
  return "";
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  T object{};
  for (auto line : text.split('\n')) {}
  return object;
}` },
  { project: 'packing-station', name: 'load is asked for a member that the object does not have: [:m:] of another class', code: R`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^Shelf, ctx)))
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]) + "\n";
  return out;
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  return std::nullopt;
}` },
  { project: 'packing-station', name: 'the optional is read where it is empty', code: R`template <class T> constexpr std::string save(const T& object) {
  std::string out;
  template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    out += std::string(identifier_of(m)) + "=" + write(object.[:m:]) + "\n";
  return out;
}

template <class T> constexpr std::optional<T> load(std::string_view text) {
  std::optional<T> object;
  for (Entry entry : entries(text)) {
    template for (constexpr std::meta::info m : std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
      if (entry.key == identifier_of(m)) read(entry.value, object->[:m:]);
  }
  return object;
}` },

  // ---- the switchboard (40 tools) ----------------------------------------
  { project: 'switchboard', name: 'every member is called, whatever it is', code: R`template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(members_of(^^T, std::meta::access_context::unprivileged())))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: 'the members are sorted out with if, not with if constexpr', code: R`template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(members_of(^^T, std::meta::access_context::unprivileged())))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m) && parameters_of(m).size() == 1)
      if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: 'the helper is constexpr, not consteval', code: R`constexpr std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m)
        && parameters_of(m).size() == 1 && type_of(parameters_of(m)[0]) == (^^int) && return_type_of(m) == (^^int))
      out.push_back(m);
  return out;
}

template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: '^^int && ...: the reflection swallows the &&', code: R`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m)
        && parameters_of(m).size() == 1 && return_type_of(m) == ^^int && type_of(parameters_of(m)[0]) == ^^int)
      out.push_back(m);
  return out;
}

template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: 'parameters_of of something that is no function', code: R`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (parameters_of(m).size() == 1 && is_function(m))
      out.push_back(m);
  return out;
}

template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: 'identifier_of of a constructor', code: R`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (is_function(m) && identifier_of(m) != "oil")
      out.push_back(m);
  return out;
}

template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: 'a function that returns void is returned', code: R`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m) && parameters_of(m).size() == 1)
      out.push_back(m);
  return out;
}

template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: 'a plain loop over a static array, and a splice in it', code: R`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m)
        && parameters_of(m).size() == 1 && type_of(parameters_of(m)[0]) == (^^int) && return_type_of(m) == (^^int))
      out.push_back(m);
  return out;
}

template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  for (std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: 'the vector of the helper kept in a constexpr variable', code: R`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m)
        && parameters_of(m).size() == 1 && type_of(parameters_of(m)[0]) == (^^int) && return_type_of(m) == (^^int))
      out.push_back(m);
  return out;
}

template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  constexpr std::vector<std::meta::info> commands = commands_of(^^T);
  template for (constexpr std::meta::info m : commands)
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: 'the function called through a pointer to member, spelled wrongly', code: R`consteval std::vector<std::meta::info> commands_of(std::meta::info type) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(type, std::meta::access_context::unprivileged()))
    if (is_function(m) && !is_special_member_function(m) && !is_constructor(m)
        && parameters_of(m).size() == 1 && type_of(parameters_of(m)[0]) == (^^int) && return_type_of(m) == (^^int))
      out.push_back(m);
  return out;
}

template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(commands_of(^^T)))
    if (command == identifier_of(m)) return [:m:](target, argument);
  return std::nullopt;
}` },
  { project: 'switchboard', name: 'members_of with the key that the workshop does not give here', code: R`template <class T> constexpr std::optional<int> dispatch(T& target, std::string_view command, int argument) {
  template for (constexpr std::meta::info m : std::define_static_array(members_of(^^T, ctx)))
    if (command == identifier_of(m)) return target.[:m:](argument);
  return std::nullopt;
}` },

  // ---- the filing cabinet (50 tools) -------------------------------------
  { project: 'filing-cabinet', name: 'the first annotation of a member that has none', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += extract<table>(annotations_of(type)[0]).name;
  sql += " (";
  for (std::meta::info m : nonstatic_data_members_of(type, std::meta::access_context::unchecked())) {
    sql += extract<column>(annotations_of(m)[0]).name;
    sql += " ";
    sql += sql_type(type_of(m));
    sql += ", ";
  }
  return sql + ")";
}` },
  { project: 'filing-cabinet', name: 'extract of an annotation of another type', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += extract<table>(annotations_of(type)[0]).name;
  sql += " (";
  for (std::meta::info m : nonstatic_data_members_of(type, std::meta::access_context::unchecked())) {
    if (annotations_of(m).empty()) sql += identifier_of(m);
    else sql += extract<column>(annotations_of(m)[0]).name;
    sql += " ";
    sql += sql_type(type_of(m));
    sql += ", ";
  }
  return sql + ")";
}` },
  { project: 'filing-cabinet', name: 'the type where its reflection is asked for', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  if (!annotations_of_with_type(type, table).empty()) sql += "x";
  return sql;
}` },
  { project: 'filing-cabinet', name: 'sql_type of the member, not of its type', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += identifier_of(type);
  sql += " (";
  for (std::meta::info m : nonstatic_data_members_of(type, std::meta::access_context::unchecked())) {
    sql += identifier_of(m);
    sql += " ";
    sql += sql_type(m);
  }
  return sql + ")";
}` },
  { project: 'filing-cabinet', name: 'a splice of something that is only known inside the function', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  auto notes = annotations_of_with_type(type, ^^table);
  if (!notes.empty()) sql += [:notes[0]:].name;
  return sql;
}` },
  { project: 'filing-cabinet', name: 'constexpr where consteval is needed', code: R`constexpr std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += identifier_of(type);
  return sql;
}` },
  { project: 'filing-cabinet', name: 'the wrong text for the test that can be seen', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += identifier_of(type);
  sql += " (";
  for (std::meta::info m : nonstatic_data_members_of(type, std::meta::access_context::unchecked())) {
    sql += identifier_of(m);
    sql += " ";
    sql += sql_type(type_of(m));
    sql += ", ";
  }
  return sql + ")";
}` },
  { project: 'filing-cabinet', name: 'extract with a type that the annotation does not have', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += extract<std::string_view>(annotations_of_with_type(type, ^^table)[0]);
  return sql;
}` },
  { project: 'filing-cabinet', name: 'an annotation compared with a type', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += identifier_of(type);
  sql += " (";
  for (std::meta::info m : nonstatic_data_members_of(type, std::meta::access_context::unchecked())) {
    for (std::meta::info a : annotations_of(m)) if (a == ^^transient) continue;
    sql += identifier_of(m);
    sql += " ";
    sql += sql_type(type_of(m));
    sql += ", ";
  }
  return sql + ")";
}` },
  { project: 'filing-cabinet', name: 'value_of, which does not exist', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE ";
  sql += value_of<table>(annotations_of_with_type(type, ^^table)[0]).name;
  return sql;
}` },
  { project: 'filing-cabinet', name: 'the char array added with +', code: R`consteval std::string create_table(std::meta::info type) {
  std::string sql = "CREATE TABLE " + extract<table>(annotations_of_with_type(type, ^^table)[0]).name + " (";
  return sql;
}` },

  // ---- the test rig (60 tools) -------------------------------------------
  { project: 'test-rig', name: 'every member of the namespace is called', code: R`template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  template for (constexpr std::meta::info test : std::define_static_array(members_of(Suite, std::meta::access_context::unchecked()))) {
    if (![:test:]())
      report += std::string(identifier_of(test)) + " failed, line " + number(source_location_of(test).line()) + "\n";
  }
  return report;
}` },
  { project: 'test-rig', name: 'sorted out with if inside template for', code: R`template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  template for (constexpr std::meta::info test : std::define_static_array(members_of(Suite, std::meta::access_context::unchecked()))) {
    if (is_function(test) && identifier_of(test).starts_with("test_")) {
      bool passed = false;
      try { passed = [:test:](); } catch (...) {}
      if (!passed) report += std::string(identifier_of(test)) + " failed, line " + number(source_location_of(test).line()) + "\n";
    }
  }
  return report;
}` },
  { project: 'test-rig', name: 'the reflection of the parameter, not its value', code: R`template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  template for (constexpr std::meta::info test : std::define_static_array(members_of(^^Suite, std::meta::access_context::unchecked()))) {
    report += identifier_of(test);
  }
  return report;
}` },
  { project: 'test-rig', name: 'line without its parentheses', code: R`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (is_function(m) && has_identifier(m) && identifier_of(m).starts_with("test_")
        && parameters_of(m).empty() && return_type_of(m) == (^^bool))
      out.push_back(m);
  return out;
}

template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  template for (constexpr std::meta::info test : std::define_static_array(tests_in(Suite))) {
    bool passed = false;
    try { passed = [:test:](); } catch (...) {}
    if (!passed)
      report += std::string(identifier_of(test)) + " failed, line " + number(source_location_of(test).line) + "\n";
  }
  return report;
}` },
  { project: 'test-rig', name: 'the test that throws is not caught', code: R`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (is_function(m) && has_identifier(m) && identifier_of(m).starts_with("test_")
        && parameters_of(m).empty() && return_type_of(m) == (^^bool))
      out.push_back(m);
  return out;
}

template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  template for (constexpr std::meta::info test : std::define_static_array(tests_in(Suite))) {
    if (![:test:]())
      report += std::string(identifier_of(test)) + " failed, line " + number(source_location_of(test).line()) + "\n";
  }
  return report;
}` },
  { project: 'test-rig', name: 'return_type_of of the variable in the namespace', code: R`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (return_type_of(m) == (^^bool) && identifier_of(m).starts_with("test_"))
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
}` },
  { project: 'test-rig', name: '^^bool && ...: the reflection swallows the &&', code: R`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (is_function(m) && has_identifier(m) && return_type_of(m) == ^^bool && parameters_of(m).empty()
        && identifier_of(m).starts_with("test_"))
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
}` },
  { project: 'test-rig', name: 'a function with a parameter is called without one', code: R`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (is_function(m) && has_identifier(m) && return_type_of(m) == (^^bool))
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
}` },
  { project: 'test-rig', name: 'the wrong text for the test that can be seen', code: R`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (is_function(m) && has_identifier(m) && identifier_of(m).starts_with("test_")
        && parameters_of(m).empty() && return_type_of(m) == (^^bool))
      out.push_back(m);
  return out;
}

template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  template for (constexpr std::meta::info test : std::define_static_array(tests_in(Suite))) {
    bool passed = false;
    try { passed = [:test:](); } catch (...) {}
    if (!passed)
      report += std::string(identifier_of(test)) + " failed in line " + number(source_location_of(test).line()) + "\n";
  }
  return report;
}` },
  { project: 'test-rig', name: 'the helper takes the namespace as a template argument and is given a value', code: R`consteval std::vector<std::meta::info> tests_in(std::meta::info suite) {
  std::vector<std::meta::info> out;
  for (std::meta::info m : members_of(suite, std::meta::access_context::unchecked()))
    if (is_function(m)) out.push_back(m);
  return out;
}

template <std::meta::info Suite> constexpr std::string run_tests() {
  std::string report;
  for (std::meta::info test : tests_in(Suite)) {
    report += std::string(identifier_of(test));
  }
  return report;
}` },
];

/**
 * typed: what stands in the gap; START for a "fix" that is compiled as it was found.
 * @typedef {{ skill: string, key: string, name: string, typed: string, says?: RegExp[], not?: RegExp[] }} OrderMistake
 */
export const START = '\u0000start';

/** @param {string} skill @param {string} key @param {([string, string] | [string, string, RegExp])[]} tries name, what is typed, and what the game must then say */
const order = (skill, key, tries) => tries.map(([name, typed, says]) => ({ skill, key, name, typed, ...(says ? { says: [says] } : {}) }));

/** @type {OrderMistake[]} */
export const ORDER_MISTAKES = [
  ...order('reflect-type', '0:0', [['one caret', '^int', /two carets/], ['the type itself', 'int'], ['typeid', 'typeid(int)'], ['the name as text', '"int"', /Nothing becomes a reflection by itself/], ['nothing after the operator', '^^']]),
  ...order('reflect-type', '2:0', [['as it was found', START]]),
  ...order('info-compare', '0:0', [['the wrong answer', 'false']]),
  ...order('info-compare', '2:0', [['as it was found', START], ['parentheses around the wrong part', 'constexpr bool ok = ^^int != (^^long && ^^int) == ^^int;', /reads && as a part of the type/]]),
  ...order('reflect-named', '0:0', [['without its namespace', '^^Crate'], ['without the operator', 'shop::Crate'], ['a dot for the namespace', '^^shop.Crate', /joined by ::\. A dot belongs to an object/]]),
  ...order('reflect-named', '2:0', [['as it was found', START]]),
  ...order('reflect-member', '0:0', [['a dot for the class', '^^Point.x'], ['without its class', '^^x'], ['a pointer to member', '&Point::x']]),
  ...order('reflect-member', '2:0', [['as it was found', START]]),
  ...order('identifier-of', '0:0', [['asked like an object', 'r.name()', /A reflection has no members/], ['a bubble of the bubble', 'identifier_of(^^r)', /The left side is "r"/], ['the wrong namespace', 'std::identifier_of(r)', /std::meta::identifier_of/], ['a name that does not exist', 'name_of(r)'], ['a parenthesis is missing', 'identifier_of(r'], ['misspelled', 'identifer_of(r)', /Is it identifier_of\?/]]),
  ...order('identifier-of', '2:0', [['as it was found', START]]),
  ...order('splice-type', '0:0', [['without the colons', '[r]', /opens with \[: and closes with :\]/], ['one colon', '[:r]'], ['a bubble of the bubble', '[:^^r:]'], ['decltype', 'decltype(r)'], ['the bubble itself', 'r', /A splice gets from the reflection to what it reflects\./]]),
  ...order('splice-type', '2:0', [['as it was found', START]]),
  ...order('splice-value', '0:0', [['the bubble called like a function', 'f(3, 4)', /Splice it, then call: \[:f:\]/], ['not called', '[:f:]', /named here and not called/], ['the call inside the frame', '[:f(3, 4):]']]),
  ...order('splice-member', '0:0', [['the bubble as a name', 'piece.m', /object\.\[:m:\]/], ['without the colons', 'piece.[m]'], ['without the object', '[:m:]', /needs its object in front/], ['an arrow', 'piece->[:m:]'], ['without the dot', 'piece[:m:]']]),
  ...order('compile-time-only', '0:0', [['as it was found', START], ['const is not enough', 'const std::meta::info r = ^^int;', /must be constexpr/], ['static', 'static std::meta::info r = ^^int;']]),
  ...order('compile-time-only', '2:0', [['inline', 'inline', /exists only while the compiler works/], ['nothing', '']]),
  ...order('consteval-fn', '0:0', [['compared with the type', 'r == int'], ['one equals sign', 'r = ^^int', /A single = assigns/], ['one caret', 'r == ^int'], ['a type trait', 'std::is_same_v<r, int>'], ['the wrong way round', 'r != ^^int']]),
  ...order('data-members', '0:0', [['without the key', 'nonstatic_data_members_of(type).size()', /the access context/], ['the list where a number is wanted', 'nonstatic_data_members_of(type, key)'], ['asked like an object', 'type.members().size()'], ['a name that does not exist', 'data_members_of(type, key).size()', /Is it nonstatic_data_members_of or static_data_members_of\?/], ['a bubble of the parameter', 'nonstatic_data_members_of(^^type, key).size()', /take the reflection of a class/], ['all members', 'members_of(type, key).size()', /The left side is 8, the right side is 2/]]),
  ...order('template-for', '2:0', [['as it was found', START]]),
  ...order('define-static-array', '0:0', [['the wrong namespace', 'std::meta::define_static_array'], ['nothing', ''], ['a vector', 'std::vector', /lives only while the compiler computes/]]),
  ...order('enumerators-of', '0:0', [['with a key', 'enumerators_of(e, std::meta::access_context::unchecked()).size()'], ['a bubble of the parameter', 'enumerators_of(^^e).size()', /takes the reflection of an enum/], ['the bubble asked for its size', 'e.size()']]),
  ...order('enum-to-name', '0:0', [['the bubble itself', 'e'], ['without the colons', '[e]', /begins a lambda/], ['the name', 'identifier_of(e)']]),
  ...order('enum-to-name', '3:0', [['as it was found', START], ['auto', '  template for (auto e : std::define_static_array(enumerators_of(^^Color)))', /template for \(constexpr auto e/]]),
  ...order('loop-members', '0:0', [['the bubble as a name', 'p.m'], ['without the object', '[:m:]'], ['without the dot', 'p[:m:]'], ['the bubble itself', 'm', /cannot be computed with/]]),
  ...order('loop-members', '3:0', [['as it was found', START]]),
  ...order('loop-any-type', '0:0', [['the type itself', 'T'], ['the object', '^^object'], ['one class only', '^^Point']]),
  ...order('null-info', '0:0', [['nullptr', 'nullptr', /Nothing becomes a reflection by itself/], ['without the braces', 'std::meta::info', /A value of it needs braces/], ['without its namespace', 'info{}'], ['zero', '0']]),
  ...order('member-by-name', '0:0', [['the bubble compared with a text', 'm == name', /One side is a reflection, the other is a value/], ['one equals sign', 'identifier_of(m) = name'], ['asked like an object', 'm.name == name'], ['strcmp', 'strcmp(identifier_of(m), name) == 0']]),
  ...order('names-table', '0:0', [['the view itself', 'identifier_of(m)', /define_static_string/], ['a pointer into the view', 'identifier_of(m).data()', /define_static_string/], ['a std::string', 'std::string(identifier_of(m))']]),
  ...order('name-to-enum', '0:0', [['the bubble compared with a text', 'name == e'], ['the value compared with a text', 'name == [:e:]'], ['only the name', 'identifier_of(e)']]),
  ...order('kinds-alias', '4:0', [['the namespace itself', 'shop'], ['the alias again', '^^sh']]),
  ...order('type-of', '0:0', [['the type itself', 'int'], ['the member', '^^Point::x']]),
  ...order('type-of', '3:0', [['as it was found', START]]),
  ...order('function-parts', '0:0', [['the whole type', 'type_of'], ['a name that does not exist', 'return_type']]),
  ...order('access-of-member', '3:0', [['asked like an object', 'm.is_private()'], ['a bubble of the bubble', 'is_private(^^m)'], ['the name of the keyword', 'm == private']]),
  ...order('ranges-on-info', '0:0', [['without its namespace', 'is_public'], ['called', 'std::meta::is_public(m)'], ['a lambda with a mistake', '[](auto m) { return m.is_public(); }']]),
  ...order('members-of', '2:0', [['as it was found', START]]),
  ...order('bases-of', '4:0', [['as it was found', START]]),
  ...order('member-functions', '0:0', [['only the constructors go', '!is_constructor(m)'], ['a name that does not exist', '!is_special(m)', /Is it is_special_member_function\?/]]),
  ...order('reflect-template', '2:0', [['as it was found', START]]),
  ...order('template-parts', '4:0', [['as it was found', START]]),
  ...order('substitute', '0:0', [['without the braces', 'substitute(^^Box, ^^int)', /in braces/], ['the type itself in the list', 'substitute(^^Box, {int})'], ['a bubble as a template argument', '^^Box<^^int>', /substitute fills a template with reflections/], ['a class that is cut already', 'substitute(^^Box<int>, {^^int})', /the reflection of a template/], ['too many arguments', 'substitute(^^Box, {^^int, ^^int})']]),
  ...order('members-to-tuple', '0:0', [['the member itself', 'm'], ['decltype', 'decltype(m)']]),
  ...order('members-to-tuple', '4:0', [['the bubble as a type', 'tuple_of_members(^^Point)', /typename \[: \.\.\. :\]/]]),
  ...order('designated-init', '0:0', [['without the dot', 'bold = true', /a dot goes in front: \.bold/], ['a colon', '.bold: true'], ['only the value', 'true']]),
  ...order('data-member-spec', '0:0', [['without the dot', 'name = "width"'], ['without the quotes', '.name = width']]),
  ...order('data-member-spec', '3:0', [['as it was found', START]]),
  ...order('consteval-block', '3:0', [['as it was found', START]]),
  ...order('define-aggregate', '4:0', [['as it was found', START]]),
  ...order('reflect-limits', '0:0', [['as it was found', START]]),
  ...order('reflect-limits', '3:0', [['the name that two functions have', '^^area', /needs one function/]]),
  ...order('reflect-constant', '0:0', [['a bubble of a number', '^^42', /reflect_constant/], ['without its namespace', 'reflect_constant(42)'], ['the number', '42']]),
  ...order('splice-needs-constant', '0:0', [['as it was found', START]]),
  ...order('splice-needs-constant', '3:0', [['as it was found', START]]),
  ...order('extract', '0:0', [['a splice of the parameter', '[:r:]', /extract<T>/], ['without the type', 'extract(r)', /must be told the type/], ['the wrong type', 'extract<double>(r)', /another type than the value has/], ['a cast', 'static_cast<int>(r)']]),
  ...order('annotations', '0:0', [['without the equals sign', '[[3]]', /begins with an equals sign/], ['one bracket', '[=3]'], ['parentheses', '[[=(3)]]x']]),
  ...order('annotations', '3:0', [['as it was found', START]]),
  ...order('annotations-typed', '0:0', [['the type itself', '!annotations_of_with_type(m, Hidden).empty()'], ['compared with the type', 'annotations_of(m)[0] == ^^Hidden'], ['the first annotation, also where there is none', 'type_of(annotations_of(m)[0]) == ^^Hidden && extract<Hidden>(annotations_of(m)[0]), true']]),
  ...order('annotations-typed', '4:0', [['as it was found', START]]),
  ...order('constexpr-exceptions', '3:0', [['as it was found', START]]),
  ...order('meta-exception', '0:0', [['without its namespace', 'const exception&', /std::meta::exception/], ['std::exception by value', 'std::exception'], ['the wrong type', 'int']]),
  ...order('splice-template', '0:0', [['the bubble as a template', 't<int>', /\[:t:\]/], ['the argument inside the frame', 'typename [:t<int>:]']]),
  ...order('splice-namespace', '0:0', [['a dot', '[:ns:].limit', /reached with ::/], ['the bubble as a namespace', 'ns::limit', /\[:ns:\]::/]]),
  ...order('splice-namespace', '3:0', [['as it was found', START]]),
  ...order('info-template-param', '0:0', [['class', 'class'], ['without its namespace', 'info']]),
  ...order('display-string', '0:0', [['the name of something without a name', 'identifier_of(^^int)'], ['the type itself', 'display_string_of(int)']]),
  ...order('source-location', '0:0', [['the standard one', 'std::source_location::current(^^Point)'], ['the type itself', 'source_location_of(Point)']]),
  ...order('kinds-template', '3:0', [['as it was found', START]]),
  ...order('where-am-i', '0:0', [['without its namespace', 'current_function()', /std::meta::current_function/], ['its own name', '^^here']]),
  ...order('where-am-i', '3:0', [['as it was found', START]]),
  ...order('complete-type', '0:0', [['a name that does not exist', 'is_complete(t)', /Is it is_complete_type\?/], ['sizeof', 'sizeof(t) > 0']]),
  ...order('value-object-variable', '4:0', [['as it was found', START]]),
  ...order('consteval-fn', '0:0', [['a brace that is never closed', 'r == ^^int; } consteval bool other() { if (true) { return true', /Expected '\}' at end of input/]]),
  ...order('names-table', '0:0', [['a parenthesis too many', 'std::define_static_string(identifier_of(m)))', /^Line 6: /]]),
];
