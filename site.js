const languageToggle = document.querySelector("#language-toggle");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-nav");
const filters = [...document.querySelectorAll("[data-filter]")];
const search = document.querySelector("#paper-search");
const paperList = document.querySelector("#paper-list");
const paperCount = document.querySelector("#paper-count");
const paperTemplate = document.querySelector("#paper-template");
const allPapers = document.querySelector("#all-papers");

const translations = [
  ["data-zh", "textContent"],
  ["data-aria-zh", "aria-label"],
  ["data-alt-zh", "alt"],
  ["data-placeholder-zh", "placeholder"],
].flatMap(([source, target]) =>
  [...document.querySelectorAll(`[${source}]`)].map(element => ({
    element,
    target,
    english: target === "textContent" ? element.textContent : element.getAttribute(target),
    chinese: element.getAttribute(source),
  }))
);

const papersByYear = [...publications].sort((a, b) => b.year - a.year);
let language = "en";
let activeFilter = "selected";

function setLanguage(nextLanguage) {
  language = nextLanguage;
  const chinese = language === "zh-CN";
  document.documentElement.lang = language;
  document.title = chinese ? "Qiao Yuan | 催化研究" : "Qiao Yuan | Catalysis Research";
  languageToggle.textContent = chinese ? "English" : "中文";
  languageToggle.lang = chinese ? "en" : "zh-CN";
  languageToggle.setAttribute("aria-label", chinese ? "View the English version" : "查看中文版");

  for (const { element, target, english, chinese: translation } of translations) {
    const value = chinese ? translation : english;
    if (target === "textContent") {
      element.textContent = value;
    } else {
      element.setAttribute(target, value);
    }
  }

  renderPublications();
}

function publicationRow(paper) {
  const row = paperTemplate.content.firstElementChild.cloneNode(true);
  row.querySelector(".paper-year").textContent = paper.year;
  row.querySelector(".paper-title").textContent = paper.title;

  const authors = row.querySelector(".paper-authors");
  paper.authors.forEach((name, index) => {
    if (index > 0) authors.append(", ");
    if (name === "Qiao Yuan") {
      const highlightedName = document.createElement("strong");
      highlightedName.textContent = name;
      authors.append(highlightedName);
    } else {
      authors.append(name);
    }
  });

  const journal = document.createElement("cite");
  journal.textContent = paper.journal;
  const citation = row.querySelector(".citation");
  citation.append(journal, ` · ${paper.details}`);

  if (paper.distinction) {
    const distinction = document.createElement("span");
    distinction.className = "paper-distinction";
    distinction.textContent = paper.distinction;
    citation.append(" ", distinction);
  }

  if (paper.doi) {
    const doi = row.querySelector(".paper-doi");
    doi.href = `https://doi.org/${paper.doi}`;
    doi.setAttribute("aria-label", `DOI · ${paper.title}`);
    doi.hidden = false;
  }
  return row;
}

function renderPublications() {
  const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const scope = {
    selected: publications.filter(paper => paper.selected),
    all: papersByYear,
    first: papersByYear.filter(paper => paper.firstAuthor),
  }[activeFilter];
  const papers = scope.filter(paper => {
    const fields = [paper.title, paper.journal, paper.year, ...paper.authors];
    const searchable = fields.join(" ").toLowerCase();
    return terms.every(term => searchable.includes(term));
  });

  const chinese = language === "zh-CN";
  const count = papers.length;
  paperCount.textContent = chinese
    ? `显示 ${count} 篇论文`
    : `Showing ${count} ${count === 1 ? "publication" : "publications"}`;

  if (count) {
    paperList.replaceChildren(...papers.map(publicationRow));
  } else {
    const empty = document.createElement("li");
    empty.className = "empty-results";
    empty.textContent = chinese
      ? "没有找到匹配的论文。请调整搜索词或筛选条件。"
      : "No publications match. Try another search or filter.";
    paperList.replaceChildren(empty);
  }
  allPapers.hidden = activeFilter !== "selected";
}

function selectFilter(filter) {
  activeFilter = filter;
  for (const button of filters) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }
  renderPublications();
}

for (const button of filters) {
  button.addEventListener("click", () => selectFilter(button.dataset.filter));
}

search.addEventListener("input", () => {
  const filter = search.value.trim() && activeFilter === "selected" ? "all" : activeFilter;
  selectFilter(filter);
});

allPapers.addEventListener("click", () => {
  selectFilter("all");
  document.querySelector('[data-filter="all"]').focus();
});

languageToggle.addEventListener("click", () => {
  setLanguage(language === "en" ? "zh-CN" : "en");
  if (location.protocol !== "file:") {
    const url = new URL(location.href);
    if (language === "zh-CN") {
      url.searchParams.set("lang", "zh");
    } else {
      url.searchParams.delete("lang");
    }
    history.replaceState(null, "", url);
  }
});

menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!open));
});

navigation.addEventListener("click", event => {
  if (event.target.closest("a")) menuToggle.setAttribute("aria-expanded", "false");
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.focus();
  }
});

const mobileNav = window.matchMedia("(max-width: 740px)");
function updateMenu() {
  menuToggle.hidden = !mobileNav.matches;
  menuToggle.setAttribute("aria-expanded", "false");
}

mobileNav.addEventListener("change", updateMenu);
navigation.dataset.ready = "";
menuToggle.dataset.ready = "";
languageToggle.hidden = false;
document.querySelector("#publication-controls").hidden = false;
updateMenu();
setLanguage(new URLSearchParams(location.search).get("lang") === "zh" ? "zh-CN" : "en");
