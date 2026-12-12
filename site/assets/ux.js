"use strict";
const $ = (s) => document.querySelector(s);
const uxLink = (text, path, cls = "") => {
  const a = el("a", cls, text);
  a.href = "#" + path;
  return a;
};
const uxButton = (text, action, cls = "ux-btn") => {
  const b = el("button", cls, text);
  b.type = "button";
  b.onclick = action;
  return b;
};
const uxGroups = [
  [
    "Персонаж",
    ["Профессии и умения", "/professions"],
    ["Таланты", "talents"],
    ["Заточка умений", "enchant-skills", "скиллы"],
    ["Навык грандмастера", "grandmaster-skill"],
    ["Бонусы рас", "race-bonuses"],
    ["Геройство", "heroism", "Элита"],
  ],
  [
    "Предметы",
    ["Экипировка", "/items/equipment"],
    ["Оружие", "/items/weapons"],
    ["Бижутерия Пит-боссов", "/items/pit-boss-jewelry"],
    ["Улучшения оружия", "enchant-weapon"],
    ["Зачарование брони и бижутерии", "enchant-armor", "чарки манускрипты"],
    ["Свойства экипировки", "equipment-properties"],
  ],
  [
    "Бонусы",
    ["Коллекции", "/collections"],
    ["Карты Сивиллы", "sibyl-cards"],
    ["Трофеи боссов", "boss-trophies"],
    ["Реликвии драконов", "dragon-relics"],
    ["Артефакты", "artifacts"],
    ["Рейтинги", "rankings"],
    ["Бонусы недель", "weekly-bonuses"],
  ],
  [
    "Гильдия и служба",
    ["Умения гильдии", "guild-skills"],
    ["Знамёна", "banners"],
    ["Награды и медали", "military-service", "лычки военная служба"],
    ["Жетоны за службу", "military-tokens", "военная служба"],
  ],
].map(([label, ...rows]) => [
  label,
  ...rows.map(([name, p, h]) => [name, p.startsWith("/") ? p : "/specifications/" + p, h]),
]);
const uxExtra = [
  ["Гайды", "/guides"],
  ["Карта мира", "/map"],
  ["Карта 2.0", "/map-v2"],
  ["Что нового", "/news"],
  ["Характеристики", "/specifications"],
];
const uxGuides = Array.from($("#guides-template").content.querySelectorAll('a[href^="#"]'), (a) => [
  a.querySelector("h2").textContent,
  a.hash.slice(1),
]);

const uxPaths = [
  "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 7 0 0 1 16 0",
  "M12 2 3 6v5q1 7 9 11 8-4 9-11V6Z M12 7v9M8 11h8",
  "M10 2q0 9-8 10 8 1 8 10 1-9 9-10-8-1-9-10M19 2v6m-3-3h6",
  "M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0",
  "M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16M16 16l6 6",
];
function glyph(i) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("class", "ux-glyph");
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(s.namespaceURI, "path");
  p.setAttribute("d", uxPaths[i]);
  s.append(p);
  return s;
}
let uxIndex;
async function getIndex() {
  // Combine static navigation with the generated index on first use.
  const list = uxGroups.flatMap(([label, ...rows]) =>
    rows.map(([n, p, h]) => [n, "Раздел · " + label, p, "", h]),
  );
  list.push(...uxExtra.concat(uxGuides).map(([n, p]) => [n, "Справочник", p]));
  return list
    .concat(await loadJson("data/search.json"))
    .map(([name, label, path, id, h]) => ({
      name,
      label,
      path,
      id,
      needle: normalize([name, label, h].join(" ")),
      key: normalize(name),
    }));
}
function uxSearch() {
  const wrap = el("div", "ux-search"),
    field = el("label", "ux-field"),
    input = el("input"),
    list = el("div", "ux-hits");
  input.type = "search";
  input.placeholder = "Название, умение, босс или ID";
  input.autocomplete = "off";
  input.setAttribute("aria-label", "Поиск по всей базе");
  list.hidden = true;
  field.append(glyph(4), input);
  wrap.append(field, list);
  let ticket = 0;
  const find = async () => {
    const q = normalize(input.value.trim()),
      t = ++ticket;
    list.scrollTop = 0;
    if (!q) {
      list.hidden = true;
      return;
    }
    list.hidden = false;
    list.replaceChildren(el("p", "", "Поиск…"));
    try {
      const index = await (uxIndex ??= getIndex());
      if (t !== ticket) return;
      const words = q.split(/\s+/),
        numeric = /^\d+$/.test(q);
      const hits = index.filter((r) =>
        numeric ? r.id === q || r.key.includes(q) : words.every((w) => r.needle.includes(w)),
      );
      const score = (r) =>
        r.id === q ? 0 : r.key === q ? 1 : r.key.startsWith(q) ? 2 : r.key.includes(q) ? 3 : 4;
      hits.sort((a, b) => score(a) - score(b));
      list.replaceChildren(
        el(
          "p",
          "",
          hits.length ? "Найдено " + hits.length : "Совпадений нет. Попробуйте другое название или ID.",
        ),
      );
      let pos = 0;
      const more = uxButton("Показать ещё", next);
      function next() {
        more.remove();
        for (const r of hits.slice(pos, pos + 14)) {
          const a = uxLink(r.name, r.path);
          a.append(el("small", "", r.label));
          list.append(a);
        }
        pos += 14;
        if (hits.length > pos) list.append(more);
      }
      next();
    } catch {
      uxIndex = null;
      list.replaceChildren(el("p", "", "Не удалось загрузить список. Повторите поиск."));
    }
  };
  input.oninput = find;
  input.onfocus = () => {
    if (input.value) find();
  };
  wrap.onkeydown = (e) => {
    if (e.key === "Escape" && !list.hidden) {
      e.preventDefault();
      list.hidden = true;
      ticket++;
    }
    if (e.key === "Enter" && e.target === input && !list.hidden) {
      list.querySelector("a")?.click();
    }
    if (e.key === "ArrowDown" && !list.hidden) {
      e.preventDefault();
      (e.target === input ? list.querySelector("a") : e.target.nextElementSibling)?.focus();
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      (e.target.previousElementSibling?.matches("a") ? e.target.previousElementSibling : input).focus();
    }
  };
  list.onclick = (e) => {
    if (e.target.closest("a")) {
      list.hidden = true;
      uxDialog.close();
    }
  };
  return wrap;
}
const uxDialog = el("dialog", "ux-dialog");
uxDialog.setAttribute("aria-label", "Поиск по базе");
const dialogHead = el("div", "ux-between");
dialogHead.append(
  el("h2", "", "Поиск по базе"),
  uxButton("Закрыть", () => uxDialog.close()),
);
uxDialog.append(dialogHead, uxSearch());
document.body.append(uxDialog);
function openSearch() {
  closeNavigation();
  uxDialog.showModal();
  uxDialog.querySelector("input").focus();
}
const globalTrigger = uxButton("", openSearch, "ux-lens");
globalTrigger.append(glyph(4));
globalTrigger.setAttribute("aria-label", "По всей базе");
globalTrigger.title = "Поиск по всей базе";
$(".header-actions").prepend(globalTrigger);
navigation.replaceChildren();
const menus = [];
for (let i = 0; i < 3; i++) {
  const menu = el("details", "ux-menu"),
    summary = el("summary", "", uxGroups[i][0]),
    body = el("div", "ux-links");
  for (const [name, path] of uxGroups[i].slice(1)) body.append(uxLink(name, path));
  if (i === 2) {
    body.append(el("strong", "", uxGroups[3][0]));
    for (const [name, path] of uxGroups[3].slice(1)) body.append(uxLink(name, path));
  }
  menu.append(summary, body);
  menu.ontoggle = () => {
    if (menu.open) menus.filter((m) => m !== menu).forEach((m) => (m.open = false));
  };
  navigation.append(menu);
  menus.push(menu);
}
navigation.append(uxLink("Гайды", "/guides"), navMaps, uxLink("Что нового", "/news", "ux-news"));
menus.push(navMaps);
navMaps.ontoggle = () => {
  if (navMaps.open) menus.slice(0, 3).forEach((m) => (m.open = false));
};
// Close related dropdowns together when the route changes or the user moves away.
const closeMenus = () => menus.forEach((m) => (m.open = false));
document.addEventListener("click", (e) => {
  if (!e.target.closest(".site-nav details") || e.target.closest("a")) closeMenus();
  if (!e.target.closest(".ux-search") && $(".ux-home .ux-hits")) $(".ux-home .ux-hits").hidden = true;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenus();
  if (e.key === "/" && !e.target.closest("input,textarea,select") && !$("dialog[open]")) {
    e.preventDefault();
    openSearch();
  }
});
function uxHome() {
  const page = el("article", "ux-home"),
    top = el("div", "ux-top"),
    title = el("h1", "", "База знаний BSFG");
  const map = uxLink("Карта мира", "/map", "ux-map");
  top.append(title, map);
  page.append(top, uxSearch());
  const layouts = el("div", "ux-layout");
  const layoutChoice = el("select");
  layoutChoice.setAttribute("aria-label", "Вид главной страницы");
  layoutChoice.add(new Option("Открытое оглавление", "grid"));
  layoutChoice.add(new Option("Выбор раздела", "tabs"));
  const narrow = matchMedia("(max-width:760px)");
  const preferred = () => viewState("ux-layout").layout || (narrow.matches ? "tabs" : "grid");
  function layout() {
    layoutChoice.value = preferred();
    page.dataset.layout = layoutChoice.value;
  }
  layoutChoice.onchange = () => {
    rememberView("ux-layout", { layout: layoutChoice.value });
    layout();
  };
  layout();
  layouts.append(layoutChoice);
  page.append(layouts);
  const grid = el("div", "ux-grid"),
    tabs = el("div", "ux-tabs");
  const controls = [];
  const select = (i) => {
    controls.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    Array.from(grid.children).forEach((section, j) =>
      section.classList.toggle("ux-active", i === Math.min(2, j)),
    );
  };
  uxGroups.forEach(([label, ...rows], i) => {
    const section = el("section"),
      h = el("h2", "", label);
    h.prepend(glyph(i));
    section.append(h);
    for (const [name, path] of rows) section.append(uxLink(name, path, "ux-topic"));
    if (i < 3) {
      const b = uxButton(label, () => select(i));
      controls.push(b);
      tabs.append(b);
    }
    grid.append(section);
  });
  select(0);
  layouts.prepend(uxLink("Все характеристики →", "/specifications", "ux-all"));
  page.append(tabs, grid);
  app.replaceChildren(page);
}
function compactCollection(card, searching) {
  const d = el("details", "ux-collection"),
    s = el("summary");
  s.append(card.querySelector("h2"), card.querySelector(".collection-purchase"), card.querySelector("dl"));
  d.append(s, ...card.children);
  card.append(d);
  const q = normalize($("#collection-search").value.trim());
  d.open = searching && (!normalize(s.textContent).includes(q) || !!d.querySelector("details[open]"));
  if (searching)
    for (const li of card.querySelectorAll("li"))
      if (normalize(li.textContent).includes(q)) li.classList.add("ux-highlight");
  return card;
}
function uxPair(first, second, a, b) {
  const tabs = el("div", "ux-tabs"),
    buttons = [a, b].map((title, i) => uxButton(title, () => choose(i)));
  function choose(i) {
    first.hidden = i !== 0;
    second.hidden = i !== 1;
    buttons.forEach((btn, j) => btn.setAttribute("aria-pressed", String(i === j)));
  }
  tabs.append(...buttons);
  first.before(tabs);
  choose(0);
}
function uxCosts(costs) {
  const panel = el("section", "ux-costs"),
    pick = el("label", "ux-between", "Целевой уровень карты"),
    choice = el("select"),
    values = el("dl");
  for (const row of costs.levels) choice.add(new Option(row.level, row.level));
  choice.value = String(
    costs.levels.filter((row) => row.gold != null).at(-1)?.level ?? costs.levels[0].level,
  );
  values.setAttribute("aria-live", "polite");
  choice.onchange = () => {
    const row = costs.levels[choice.selectedIndex];
    values.replaceChildren();
    for (const [key, name] of [
      ["character_level", "Уровень персонажа"],
      ["closed_cards", "Закрытые карты"],
      ["book_fragments", "Обрывки утерянных книг"],
      ["gold", "Золото"],
    ]) {
      const value = row[key];
      values.append(
        el("dt", "", name),
        el(
          "dd",
          "",
          value == null ? "Неизвестно" : value === 0 ? "Не требуется" : value.toLocaleString("ru-RU"),
        ),
      );
    }
  };
  choice.onchange();
  pick.append(choice);
  const all = el("details", "ux-all-levels");
  all.append(el("summary", "", "Все уровни и источники"), renderSibylUpgradeCosts(costs));
  panel.append(pick, values, el("p", "", "Затраты на один шаг улучшения без учёта предыдущих уровней."), all);
  return panel;
}
function uxPage(path) {
  closeMenus();
  document.body.classList.toggle("ux-start", path === "/");
  for (const a of navigation.querySelectorAll("a")) {
    if (path === a.hash.slice(1) || path.startsWith(a.hash.slice(1) + "/"))
      a.setAttribute("aria-current", path === a.hash.slice(1) ? "page" : "location");
    else a.removeAttribute("aria-current");
  }

  const params = new URLSearchParams(location.hash.split("?")[1]);
  const query = params.get("q");
  if (query) {
    const field = $("#skill-search, #map-search, #collection-search");
    if (field) {
      if ($("#collection-characteristic")) $("#collection-characteristic").value = "";
      field.value = query;
      field.dispatchEvent(new Event("input"));
      if (path === "/map") {
        const marker = params.get("marker");
        const matches = Array.from(app.querySelectorAll("#map-matches button"));
        (matches.find(button => button.dataset.marker === marker) || matches[0])?.click();
      }
    }
  }
  const second = $("#progression-table-heading")?.parentElement;
  if ($(".ux-costs")) uxPair($(".ux-costs"), second, "Стоимость улучшения", "Эффекты карт");
  if ($("#military-kind")) uxPair($("#progression-calculator"), second, "Калькулятор", "Таблица эффектов");
  if ($(".armor-enchant-page")) {
    const rules = $(".armor-enchant-manuscripts"),
      eff = $("#armor-enchant-effects-heading").parentElement;
    rules.prepend($(".armor-enchant-page .hero-copy"));
    rules.append(...eff.querySelectorAll(".armor-enchant-note"));
    rules.before(eff);
    uxPair(eff, rules, "Подбор свойств", "Как зачаровать");
  }
  if ($(".equipment-toolbar")) $(".equipment-toolbar").prepend($(".equipment-category-picker"));
  if (path === "/map") {
    $(".map-source")?.prepend(uxLink("Карта 2.0 →", "/map-v2"));
  }
  if ($(".text-guide")) {
    const nav = el("nav", "ux-guide");
    $(".guide-sections")
      .querySelectorAll("h2")
      .forEach((h) => nav.append(uxButton(h.innerText, () => h.scrollIntoView({ block: "start" }))));
    $(".guide-sections").before(nav);
  }
}
let uxTable = false;
function uxGearSwitch(refresh) {
  const box = el("div", "ux-tabs ux-modes");
  const buttons = ["Карточки", "Таблица"].map((caption, i) =>
    uxButton(caption, () => {
      uxTable = !!i;
      update();
      refresh();
    }),
  );
  function update() {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(uxTable === !!i)));
  }
  update();
  box.append(...buttons);
  $(".equipment-category-heading").append(box);
}
// Both layouts share the same filtered entries and full item dialogs.
function uxGearResults({
  results,
  matches,
  query,
  data,
  path,
  catalog,
  category,
  dialog,
  rank,
  selectedParameters,
}) {
  results.replaceChildren();
  results.classList.toggle("ux-tabular", uxTable || !matches.length);
  if (!matches.length) {
    const area = el("div", "ux-empty"),
      text = el(
        "p",
        "",
        "Нет совпадений · " + catalog.categories[category] + " · " + rank.selectedOptions[0].textContent,
      );
    area.append(text);
    if (query) {
      const others = data.items.filter(
        (x) => String(x.id) === query || normalize(x.name + " " + (x.label || "")).includes(query),
      );
      if (others.length) {
        area.append(el("p", "", "В других категориях, рангах или без фильтров · " + others.length));
        const show = uxButton("Ещё", more);
        let offset = 0;
        function more() {
          show.remove();
          for (const x of others.slice(offset, offset + 12)) {
            const a = uxLink(
              x.name +
                " · " +
                catalog.categories[x.category] +
                " · " +
                (x.rank || "Без ранга") +
                " · ID " +
                x.id,
              path + "/" + x.category + "?id=" + x.id + "&rank=" + x.rank,
              "ux-topic",
            );
            area.append(a);
          }
          offset += 12;
          if (offset < others.length) area.append(show);
        }
        more();
      }
    }
    area.append(
      uxButton("Сбросить фильтры", () => {
        const s = $("#equipment-search");
        s.value = "";
        rank.value = "all";
        selectedParameters.clear();
        $(".equipment-parameter-filter button")?.click();
        rank.dispatchEvent(new Event("change"));
        s.focus();
      }),
    );
    results.append(area);
    return;
  }
  if (!uxTable) {
    results.append(
      ...matches.map(({ variants, match }) =>
        renderEquipmentPreview(variants, match, dialog, catalog.previewStats),
      ),
    );
    return;
  }
  const table = el("table", "ux-compare"),
    header = table.createTHead().insertRow(),
    body = table.createTBody();
  const keys = catalog.previewStats
    ? ["pAttack", "mAttack", "pAttackSpeed", "pCritical"]
    : ["pDefense", "mDefense"];
  if (["rod", "rod-symbol", "stick"].includes(category)) keys.splice(0, 2, "mAttack", "pAttack");
  const stats = keys.filter((k) =>
    matches.some(({ match }) => match.items.some((i) => i.stats?.[k] != null)),
  );
  for (const label of [
    "Предмет",
    "Ранг",
    ...stats.map((k) => equipmentParameterLabel(k)),
    ...(stats.length ? [] : ["Свойства"]),
  ])
    header.append(el("th", "", label));
  for (const { match, variants } of matches) {
    const row = body.insertRow(),
      x = match.items[0];
    const open = uxButton(
      "",
      () => {
        const preview = renderEquipmentPreview(variants, match, dialog, catalog.previewStats);
        const trigger = preview.querySelector(".equipment-preview-view");
        if (trigger) trigger.click();
        else {
          $("#equipment-dialog-title").textContent = x.name;
          dialog.querySelector(".equipment-dialog-content").replaceChildren(preview);
          dialog.showModal();
        }
        dialog.addEventListener("close", () => open.focus({ preventScroll: true }), { once: true });
      },
      "ux-item",
    );
    const label = el("span", "", x.name);
    if (x.label || String(x.id) === query)
      label.append(
        el("small", "", [x.label, String(x.id) === query ? "ID " + x.id : ""].filter(Boolean).join(" · ")),
      );
    open.append(renderIcon(localIconUrl(x.icon), x.name, "branch-icon"), label);
    row.insertCell().append(open);
    row.insertCell().textContent = x.rank || "—";
    for (const key of stats) {
      const nums = match.items.map((x) => x.stats?.[key]).filter((v) => v != null);
      row.insertCell().textContent = nums.length
        ? EQUIPMENT_STAT_FORMAT.format(nums.reduce((a, b) => a + b, 0))
        : "—";
    }
    if (!stats.length) row.insertCell().textContent = x.effects?.join(" · ") || x.enchant_effect || "—";
  }
  results.append(table);
}
addEventListener("hashchange", route);
route();
