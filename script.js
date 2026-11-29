const people = window.peopleData || [];
const episodes = window.episodesData || [];
const clues = window.cluesData || [];
const story = window.storyData || [];
const theoriesData = window.theoriesData || {};
const grid = document.getElementById("peopleGrid");
const cluesGrid = document.getElementById("clues-container");
const storyGrid = document.getElementById("story-container");
const theoriesContainer = document.getElementById("theories-container");
const discussionContainer = document.getElementById("discussion-container");
function getSelectedEpisode() {
const savedEpisode = Number(localStorage.getItem("waterlilyLastEpisode"));
if (Number.isInteger(savedEpisode) &&savedEpisode >= 1 &&savedEpisode <= 23){
return savedEpisode;}
return 1;}
function createElement(tag, className, text) {
const element = document.createElement(tag);
if (className) element.className = className;
if (text !== undefined && text !== null) {element.textContent = text;}
return element;}
function appendList(parent, title, items) {if (!items || !items.length) return;
const heading = createElement("h4", "", title);parent.appendChild(heading);
const list = document.createElement("ul");items.forEach(item => {
const li = createElement("li", "", item);list.appendChild(li);});
parent.appendChild(list);}
function renderClues() {
if (!cluesGrid) return;
const selectedEpisode = getSelectedEpisode();
cluesGrid.innerHTML = "";clues
.filter(clue => clue.revealEpisode <= selectedEpisode)
.forEach(clue => {
const card = createElement("article", "card");
card.appendChild(createElement("span", "tag", clue.status));
card.appendChild(createElement("h3", "", clue.name));
card.appendChild(createElement("p", "", clue.type));
card.appendChild(createElement("p", "", clue.description));
if (clue.relatedPeople && clue.relatedPeople.length) {
card.appendChild(
createElement(
"p",
"",
"Связанные персонажи: " + clue.relatedPeople.join(", ")));}
cluesGrid.appendChild(card);});}
let storySliderIndex = 0;
function renderStory() {
if (!storyGrid) return;
const selectedEpisode = getSelectedEpisode();
const periodRank = {past: 0, "past-uncertain": 1, "after-death": 2, present: 3};
const visible = story
.filter(event => Number(event.revealEpisode) <= selectedEpisode)
.slice()
.sort((a,b) => {
const pa = periodRank[a.storyPeriod || (a.type === "флешбек" ? "past-uncertain" : "present")] ?? 3;
const pb = periodRank[b.storyPeriod || (b.type === "флешбек" ? "past-uncertain" : "present")] ?? 3;
return pa - pb || Number(a.episode) - Number(b.episode) || String(a.id).localeCompare(String(b.id), "en");
});
storyGrid.innerHTML = "";
storySliderIndex = Math.min(storySliderIndex, Math.max(0, visible.length - 1));
if (!visible.length) {
storyGrid.textContent = "Пока нет доступных записей.";
return;
}
const labels = {
past: "Прошлое — до гибели Лили",
"past-uncertain": "Прошлое — точное место во времени не установлено",
"after-death": "После гибели Лили",
present: "Возвращение Райли и настоящее"
};
const event = visible[storySliderIndex];
const phase = event.storyPeriod || (event.type === "флешбек" ? "past-uncertain" : "present");
const controls = createElement("div", "story-slider-controls");
const count = createElement("div", "story-slider-count", String(storySliderIndex + 1).padStart(2,"0") + " / " + String(visible.length).padStart(2,"0"));
const range = document.createElement("input");
range.type = "range";
range.className = "story-slider-range";
range.min = "0";
range.max = String(visible.length - 1);
range.step = "1";
range.value = String(storySliderIndex);
range.setAttribute("aria-label", "Перемещение по событиям истории дела");
const buttons = createElement("div", "story-slider-buttons");
const previous = createElement("button", "story-slider-button", "← Предыдущее");
previous.type = "button";
previous.disabled = storySliderIndex === 0;
previous.dataset.storyStep = "-1";
const next = createElement("button", "story-slider-button", "Следующее →");
next.type = "button";
next.disabled = storySliderIndex === visible.length - 1;
next.dataset.storyStep = "1";
buttons.append(previous,next);
controls.append(count,range,buttons);
const card = createElement("article", "card story-event-card");
card.appendChild(createElement("span", "story-period-label", labels[phase] || "Событие"));
card.appendChild(createElement("span", "tag", event.type));
card.appendChild(createElement("h3", "", event.title));
card.appendChild(createElement("p", "", event.description));
card.appendChild(createElement("span", "tag", "Информация открывается с серии " + event.revealEpisode));
storyGrid.append(controls,card);
}
if (storyGrid && !storyGrid.dataset.sliderBound) {
storyGrid.dataset.sliderBound = "true";
storyGrid.addEventListener("input", event => {
if (event.target.matches(".story-slider-range")) {
storySliderIndex = Number(event.target.value);
renderStory();
}
});
storyGrid.addEventListener("click", event => {
const button = event.target.closest("[data-story-step]");
if (!button || button.disabled) return;
const selectedEpisode = getSelectedEpisode();
const total = story.filter(item => Number(item.revealEpisode) <= selectedEpisode).length;
storySliderIndex = Math.max(0, Math.min(total - 1, storySliderIndex + Number(button.dataset.storyStep)));
renderStory();
});
}
function renderTimeline() {
const timelineContainer = document.getElementById("timeline-container");
if (!timelineContainer) return;
const selectedEpisode = getSelectedEpisode();
const events = (window.timelineData || []).filter(event => Number(event.revealEpisode) <= selectedEpisode);
timelineContainer.innerHTML = "";
if (!events.length) {timelineContainer.textContent = "Пока нет доступных событий.";return;}
const groups = [
{ title: "Прошлое", match: ["прошлое"] },
{ title: "Последнее лето", match: ["последнее лето"] },
{ title: "После гибели Лили", match: ["после гибели лили"] },
{ title: "Пятилетний промежуток", match: ["пять лет", "пятилет"] },
{ title: "Настоящее", match: ["настоящее"] }
];
const usedEvents = new Set();
function addEventCard(event, index) {
const card = createElement("article", "card timeline-card");
card.appendChild(createElement("span", "timeline-index", String(index).padStart(2,"0")));
card.appendChild(createElement("span", "tag", event.category || "Событие"));
const dateText = [event.period,event.when,event.precision].filter(Boolean).join(" · ");
if (dateText) card.appendChild(createElement("p", "timeline-date", dateText));
card.appendChild(createElement("h3", "", event.title));
card.appendChild(createElement("p", "", event.description));
if (event.eventEpisode) card.appendChild(createElement("span", "tag", "Событие: серия " + event.eventEpisode));
if (event.status) card.appendChild(createElement("span", "tag", event.status));
if (event.people && event.people.length) card.appendChild(createElement("p","timeline-people","Связанные персонажи: " + event.people.join(", ")));
if (event.note) card.appendChild(createElement("p", "timeline-note", event.note));
return card;
}
let index=0;
groups.forEach(group => {
const groupEvents = events.filter(event => {
const period = String(event.period || "").toLowerCase();
return group.match.some(value => period.includes(value));
});
if (!groupEvents.length) return;
const section = createElement("section", "timeline-section");
section.appendChild(createElement("h2", "", group.title));
const list = createElement("div","timeline-list");
groupEvents.forEach(event => {list.appendChild(addEventCard(event,++index));usedEvents.add(event);});
section.appendChild(list);
timelineContainer.appendChild(section);
});
const otherEvents = events.filter(event => !usedEvents.has(event));
if (otherEvents.length) {
const section = createElement("section", "timeline-section");
section.appendChild(createElement("h2", "", "Другие события"));
const list = createElement("div","timeline-list");
otherEvents.forEach(event => list.appendChild(addEventCard(event,++index)));
section.appendChild(list);
timelineContainer.appendChild(section);
}
}
function render(q ="") {
if (!grid) return;
const selectedEpisode = getSelectedEpisode();
grid.innerHTML = "";
people.filter(person =>
person.firstEpisode <= selectedEpisode &&
(person.name + " " + person.role)
.toLowerCase()
.includes(q.toLowerCase()))
.forEach(person => {
const card = createElement("article", "card people-card");
const visibleFacts = person.facts.filter(
fact => fact.episode <= selectedEpisode);
const selectedLookId = person.id === "riley-pierce" ? localStorage.getItem("waterlily-riley-look") : null;
const selectedLook = person.id === "riley-pierce" ? (person.looks || []).find(look => look.id === selectedLookId) : null;
if (person.id === "riley-pierce") {
if (selectedLook) {
const portrait = document.createElement("img");
portrait.className = "people-portrait riley-portrait";
portrait.src = selectedLook.image;
portrait.alt = "Райли — " + selectedLook.label + " внешность";
portrait.loading = "lazy";
portrait.decoding = "async";
card.appendChild(portrait);
} else {
card.appendChild(createElement("div","people-portrait riley-portrait-placeholder","Внешность не выбрана"));
}
} else if (person.image) {
const portrait = document.createElement("img");
portrait.className = "people-portrait";
portrait.src = person.image;
portrait.alt = "Портрет: " + person.name;
portrait.loading = "lazy";
portrait.decoding = "async";
card.appendChild(portrait);
}
card.appendChild(createElement("span", "tag", person.role));
card.appendChild(createElement("h3", "", person.name));
card.appendChild(
createElement("p", "", "Материалы досье: " + visibleFacts.length));
const button = createElement("button", "", "Подробнее");
button.type = "button";
const details = createElement("div", "detail");
details.hidden = true;
details.id = "person-details-" + person.id;
visibleFacts.forEach(fact => {
details.appendChild(createElement("p", "", fact.text));});
button.setAttribute("aria-controls", details.id);
button.setAttribute("aria-expanded", "false");
button.addEventListener("click", () => {
const isOpening = details.hidden;
details.hidden = !isOpening;
button.setAttribute("aria-expanded", String(isOpening));
button.textContent = isOpening ? "Свернуть" : "Подробнее";
});
card.append(button, details);
grid.appendChild(card);});}
// Теории и открытые вопросы
function renderTheories() {
if (!theoriesContainer) return;
const selectedEpisode = getSelectedEpisode();
theoriesContainer.innerHTML = "";
function addSection(title) {
const section = document.createElement("section");
section.className = "theory-section";
section.appendChild(createElement("h3", "", title));
const cards = createElement("div","theory-grid");
section.appendChild(cards);
theoriesContainer.appendChild(section);
return cards;}
function addCard(parent, item, category) {const card = createElement("article", "card");
if (category) {card.appendChild(createElement("span", "tag", category));}
if (item.status) {card.appendChild(createElement("span", "tag", item.status));}card.appendChild(createElement("h3", "", item.title));
if (item.formulation) {card.appendChild(createElement("p", "", item.formulation));}
if (item.description) {card.appendChild(createElement("p", "", item.description));}
if (item.arguments) {appendList(card, "Аргументы", item.arguments);}
if (item.counterarguments) {appendList(card, "Контраргументы", item.counterarguments);}
if (item.facts) {appendList(card, "Что известно", item.facts);}
if (item.unknowns) {appendList(card, "Что ещё предстоит выяснить", item.unknowns);}
if (item.notes) {card.appendChild(createElement("p", "", item.notes));}
if (item.keyEpisodes && item.keyEpisodes.length) {const visibleEpisodes = item.keyEpisodes.filter(episode => episode <= selectedEpisode);
if (visibleEpisodes.length) {card.appendChild(
createElement(
"span",
"tag",
"Связанные серии: " + visibleEpisodes.join(", ")));}}
if (item.revealEpisode) {card.appendChild(
createElement(
"span",
"tag",
"Доступно с серии " + item.revealEpisode));}
parent.appendChild(card);}
// Теории
const theories = (theoriesData.theories || []).filter(item => item.revealEpisode <= selectedEpisode);
if (theories.length) {const section = addSection("Теории и версии");theories.forEach(item => {addCard(section, item, item.category);});}
// Открытые вопросы
const questions = (theoriesData.questions || []).filter(item => item.revealEpisode <= selectedEpisode);
if (questions.length) {
const section = addSection("Открытые вопросы");questions.forEach(item => {
const card = createElement("article", "card");
card.appendChild(createElement("span", "tag", item.category));
card.appendChild(createElement("h3", "", item.title));appendList(card, "Что известно", item.facts);appendList(card, "Что неизвестно", item.unknowns);
if (item.relatedTheories && item.relatedTheories.length) {const relatedNames = item.relatedTheories.map(id => (theoriesData.theories || []).find(theory => theory.id === id)).filter(theory => theory && theory.revealEpisode <= selectedEpisode).map(theory => theory.title);appendList(card, "Связанные теории", relatedNames);}
if (item.notes) {card.appendChild(createElement("p", "", item.notes));}
if (item.keyEpisodes) {const visibleEpisodes = item.keyEpisodes.filter(episode => episode <= selectedEpisode);
if (visibleEpisodes.length) {
card.appendChild(
createElement(
"span",
"tag",
"Связанные серии: " + visibleEpisodes.join(", ")));}}
section.appendChild(card);});}
// Материалы расследования: переходы в существующие разделы и отдельные страницы карт
const materials = (theoriesData.sourceMaterials || []).filter(item => item.revealEpisode <= selectedEpisode);
if (materials.length) {
 const section = addSection("Материалы расследования");
 const destinations = {"chronology":"timeline","letters-register":"archive","clue-map":"clue-map","locations-map":"locations-map"};
 materials.forEach(item => {
  const card = createElement("article","card material-link");
  card.dataset.openPanel = destinations[item.id] || "";
  card.tabIndex = 0;
  card.setAttribute("role","link");
  card.setAttribute("aria-label","Открыть: " + item.title);
  card.appendChild(createElement("h3","",item.title));
  if (item.description) card.appendChild(createElement("p","",item.description));
  section.appendChild(card);
 });
}
// Короткое примечание вместо отдельной крупной плашки
const note = createElement("p","theory-note","Примечание: факты, выводы и гипотезы — разные уровни достоверности. Отсутствие сведений само по себе не доказывает конкретную версию.");
theoriesContainer.appendChild(note);
if (!theoriesContainer.children.length) {theoriesContainer.textContent = "Пока нет доступных материалов.";}}
// Самостоятельный раздел тем для обсуждения
function renderDiscussionTopics() {
if (!discussionContainer) return;
const selectedEpisode = getSelectedEpisode();
discussionContainer.innerHTML = "";
const topics = (theoriesData.discussionTopics || []).filter(item => Number(item.revealEpisode) <= selectedEpisode);
topics.forEach(item => {
const card = createElement("article","card discussion-card");
card.appendChild(createElement("span","tag","ТЕМА ДЛЯ ОБСУЖДЕНИЯ"));
card.appendChild(createElement("h3","",item.title));
card.appendChild(createElement("p","",item.description));
card.appendChild(createElement("span","tag","Доступно с серии "+item.revealEpisode));
discussionContainer.appendChild(card);
});
if (!topics.length) discussionContainer.textContent = "Темы откроются по мере прохождения серий.";
}
// Личное досье читателя
function renderDossier() {
const container = document.getElementById("reader-dossier");
if (!container) return;
const episode = getSelectedEpisode();
const level = episode <= 7 ? "Светлая зона" : episode <= 15 ? "Глубокая вода" : "Запертая библиотека";
const polls = theoriesData.polls || [];
const completed = polls.filter(item => localStorage.getItem("waterlily-poll-"+item.id) !== null).length;
container.innerHTML = "";
container.appendChild(createElement("span","tag","ДОСЬЕ № WL—READER"));
container.appendChild(createElement("h3","","Читательский профиль"));
const rows = [
["Последняя прочитанная серия",String(episode).padStart(2,"0")+" / 23"],
["Уровень спойлеров",level],
["Пройдено опросов",completed+" из "+polls.length]
];
rows.forEach(([label,value]) => {
const row = createElement("div","dossier-row");
row.append(createElement("span","",label),createElement("strong","",value));
container.appendChild(row);
});
const riley = people.find(person => person.id === "riley-pierce");
const selectedLookId = localStorage.getItem("waterlily-riley-look") || "";
const selectedLook = (riley?.looks || []).find(look => look.id === selectedLookId);
container.appendChild(createElement("h3","riley-look-heading","Внешность Райли"));
container.appendChild(createElement("p","dossier-note","Выбери один из четырёх вариантов. Выбор сохранится в этом браузере и будет использоваться в карточке Райли."));
const choices = createElement("div","riley-look-choices");
(riley?.looks || []).forEach(look => {
const choice = document.createElement("button");
choice.type = "button";
choice.className = "riley-look-choice" + (look.id === selectedLookId ? " selected" : "");
choice.setAttribute("aria-pressed",String(look.id === selectedLookId));
const image = document.createElement("img");
image.src = look.image;
image.alt = "";
image.loading = "lazy";
image.decoding = "async";
choice.append(image,createElement("span","",look.label));
choice.addEventListener("click",() => {
localStorage.setItem("waterlily-riley-look",look.id);
renderDossier();
render(document.getElementById("search")?.value || "");
});
choices.appendChild(choice);
});
container.appendChild(choices);
if (selectedLook) container.appendChild(createElement("p","riley-look-selected","Выбрана: " + selectedLook.label));
}
function renderPolls(container) {
const selectedEpisode = getSelectedEpisode();
const polls = (theoriesData.polls || []).filter(item => item.revealEpisode <= selectedEpisode);
if (polls.length) {const heading = createElement("h3","reader-polls-heading","Опросы");
container.appendChild(heading);
const section = createElement("div","reader-polls-grid");
polls.forEach(item => {
const card = createElement("article", "card poll-card");
card.appendChild(createElement("h3", "", item.title));
const group = createElement("div","poll-options");
const savedVote = localStorage.getItem("waterlily-poll-"+item.id) || "";
item.options.forEach((option,index) => {
const label = createElement("label","poll-option");
const radio = document.createElement("input");
radio.type = "radio"; radio.name = "poll-"+item.id; radio.value = String(index);
radio.checked = savedVote === String(index);
label.append(radio,createElement("span","",option)); group.appendChild(label);
});
const voteButton = createElement("button","poll-vote","Сохранить ответ");
voteButton.type = "button";
const voteStatus = createElement("span","poll-vote-status",savedVote ? "Ваш выбор сохранён в этом браузере." : "");
voteButton.addEventListener("click",() => {
const chosen = group.querySelector('input[type="radio"]:checked');
if(!chosen){voteStatus.textContent="Сначала выберите вариант.";return;}
localStorage.setItem("waterlily-poll-"+item.id,chosen.value);
voteStatus.textContent="Ответ сохранён в этом браузере.";
renderDossier();
});
card.append(group,voteButton,voteStatus);section.appendChild(card);});
container.appendChild(section);
}
}



// Отдельный интерактивный раздел для вопросов читателям
function renderReaderQuestions() {
const container = document.getElementById("reader-questions-container");
if (!container) return;
const selectedEpisode = getSelectedEpisode();
const questions = theoriesData.readerQuestions || [];
container.innerHTML = "";
renderPolls(container);
const available = questions.filter((question,index) => {
const requiredEpisodes = [15,15,15,15,15,15,15,15,15,15];
return selectedEpisode >= (requiredEpisodes[index] || 15);
});
if (!available.length) {
container.appendChild(createElement("p","reader-questions-locked-note","Личные вопросы откроются после 15-й серии."));
return;
}
available.forEach((question,index) => {
const card = createElement("article","card reader-question-card");
card.appendChild(createElement("span","tag","ВОПРОС ЧИТАТЕЛЮ · "+String(index+1).padStart(2,"0")));
card.appendChild(createElement("h3","",question));
const answer = document.createElement("textarea");
answer.className = "reader-answer";
answer.rows = 3;
answer.placeholder = "Твоя версия, наблюдения или аргументы…";
answer.setAttribute("aria-label","Ответ на вопрос: "+question);
const key = "waterlily-reader-answer-"+index;
try { answer.value = localStorage.getItem(key) || ""; } catch(error) {}
const actions = createElement("div","reader-answer-actions");
const save = createElement("button","reader-answer-save","Сохранить заметку");
save.type = "button";
const status = createElement("span","reader-answer-status","");
save.addEventListener("click",() => {
try {
localStorage.setItem(key,answer.value);
status.textContent = "Сохранено в этом браузере";
} catch(error) {
status.textContent = "Не удалось сохранить заметку";
}
});
actions.append(save,status);
card.append(answer,actions);
container.appendChild(card);
});
}
// Архив документов
function renderDocuments() {
const container = document.getElementById("documents-container");
if (!container) return;
const selectedEpisode = getSelectedEpisode();
const documents = (window.documentsData || []).filter(item => {
let revealEpisode = Number(item.revealEpisode);
if (!Number.isFinite(revealEpisode)) {
const matches = String(item.episode || "").match(/1x\d+/g);
if (!matches || !matches.length) return false;
const lastMatch = matches[matches.length - 1];revealEpisode = Number(lastMatch.replace("1x", ""));}
return revealEpisode <= selectedEpisode;});container.innerHTML = "";documents.forEach(item => {
const card = createElement("article", "card");card.appendChild(createElement("span", "tag", item.category));card.appendChild(createElement("h3", "", item.title));
if (item.episode) {card.appendChild(createElement("span", "tag", item.episode));}
if (item.discoverer) {card.appendChild(createElement("p", "", "Обнаружил: " + item.discoverer));}
if (item.status) {card.appendChild(createElement("p", "", "Статус: " + item.status));}
if (item.description) {card.appendChild(createElement("p", "", item.description));}
if (Array.isArray(item.details)) {appendList(card, "Подробности", item.details);} 
else if (item.details) {card.appendChild(createElement("p", "", item.details));}
if (item.note) {card.appendChild(createElement("p", "", item.note));}container.appendChild(card);});
if (!documents.length) {container.textContent = "В архиве пока нет документов.";}}
// Первоначальная отрисовка
render();
renderClues();
renderTimeline();
renderStory();
renderTheories();
renderDiscussionTopics();
renderDossier();
renderReaderQuestions();
renderDocuments();
// Поиск персонажей
const searchInput = document.getElementById("search");
if (searchInput) {searchInput.addEventListener("input", event => {render(event.target.value);});}
// Единый переход между внутренними страницами архива
function showPanel(panelId) {
 document.querySelectorAll(".main-nav button").forEach(item => item.classList.remove("active"));
 document.querySelectorAll(".panel").forEach(panel => panel.classList.remove("active"));
 const page = document.getElementById(panelId);
 if (!page) return;
 page.classList.add("active");
 const navButton = document.querySelector('.main-nav button[data-tab="' + panelId + '"]');
 if (navButton) navButton.classList.add("active");
 window.scrollTo({top:0,behavior:"smooth"});
}
// Переключение вкладок
document.querySelectorAll(".main-nav button").forEach(button => {
 button.addEventListener("click", () => showPanel(button.dataset.tab));
});
// Переходы из карточек материалов расследования
theoriesContainer?.addEventListener("click", event => {
 const card = event.target.closest("[data-open-panel]");
 if (card?.dataset.openPanel) showPanel(card.dataset.openPanel);
});
theoriesContainer?.addEventListener("keydown", event => {
 const card = event.target.closest("[data-open-panel]");
 if (card && (event.key === "Enter" || event.key === " ")) {
  event.preventDefault();
  showPanel(card.dataset.openPanel);
 }
});
// Возврат с отдельных страниц карт к материалам расследования
document.querySelectorAll("[data-back-to-materials]").forEach(button => {
 button.addEventListener("click", () => showPanel("questions"));
});
// Переходы с главной страницы
document.querySelectorAll(".home-card").forEach(button => {button.addEventListener("click", () => {document.querySelectorAll(".main-nav button").forEach(item => {item.classList.remove("active");});
document.querySelectorAll(".panel").forEach(panel => {panel.classList.remove("active");});
const page = document.getElementById(button.dataset.tab);
if (page) {page.classList.add("active");}
const navButton = document.querySelector('.main-nav button[data-tab="' + button.dataset.tab + '"]');
if (navButton) {navButton.classList.add("active");}});});

// Плитки рабочего стола расследования
document.querySelectorAll(".dashboard-tile[data-tab]").forEach(button => {
button.addEventListener("click", () => {
document.querySelectorAll(".main-nav button").forEach(item => item.classList.remove("active"));
document.querySelectorAll(".panel").forEach(panel => panel.classList.remove("active"));
const page = document.getElementById(button.dataset.tab);
if (page) page.classList.add("active");
const navButton = document.querySelector('.main-nav button[data-tab="' + button.dataset.tab + '"]');
if (navButton) navButton.classList.add("active");
});
});
// Кнопка личного досье в верхней строке архива
document.querySelector(".archive-dossier-link")?.addEventListener("click", () => {
document.querySelectorAll(".main-nav button").forEach(item => item.classList.remove("active"));
document.querySelectorAll(".panel").forEach(panel => panel.classList.remove("active"));
document.getElementById("dossier")?.classList.add("active");
});
// Выбор серии
const episodeGate = document.getElementById("episode-gate");
function selectEpisode(episode) {storySliderIndex = 0; episode = Number(episode);
if (episode < 1 || episode > 23) return;
localStorage.setItem("waterlilyLastEpisode", episode);
document.querySelectorAll("[data-view-episode]").forEach(button => {
button.classList.toggle("active",Number(button.dataset.viewEpisode) === episode);});
const gate = document.getElementById("episode-gate");
if (gate) {gate.hidden = true; gate.classList.add("is-hidden");}
closeEpisodeModal();
render(document.getElementById("search")?.value || "");
renderClues();
renderStory();
renderTimeline();
renderTheories();
renderDiscussionTopics();
renderDossier();
renderReaderQuestions();
renderEpisodeDescription();
renderDocuments();}
// Кнопки серий под меню
document.querySelectorAll("[data-view-episode]").forEach(button => {
button.addEventListener("click", () => {
selectEpisode(button.dataset.viewEpisode);});});
// Кнопки начального окна
document.querySelectorAll(".episode-gate-grid button").forEach(button => {
button.addEventListener("click", () => {selectEpisode(button.dataset.episode);});});
// Описание серии
function renderEpisodeDescription() {
const selectedEpisode = getSelectedEpisode();
const episode = episodes.find(item => item.number === selectedEpisode);
if (!episode) return;
const number = document.getElementById("episode-number");
const title = document.getElementById("episode-title");
const summary = document.getElementById("episode-summary");
const description = document.getElementById("episode-full-description");
const detailsButton = document.getElementById("episode-details-button");
if (number) {number.textContent ="СЕРИЯ " + String(episode.number).padStart(2, "0");}
if (title) title.textContent = episode.title;
if (summary) summary.textContent = episode.summary;
if (description) {description.textContent = episode.description;description.style.display = "none";}
if (detailsButton) {detailsButton.textContent = "Читать полное описание";}}
renderEpisodeDescription();
// Кнопка полного описания серии
const episodeDetailsButton = document.getElementById("episode-details-button");
const episodeFullDescription = document.getElementById("episode-full-description");
if (episodeDetailsButton && episodeFullDescription) {episodeDetailsButton.addEventListener("click", () => {
const isHidden = getComputedStyle(episodeFullDescription).display === "none";episodeFullDescription.style.display = isHidden ? "block" : "none";episodeDetailsButton.textContent = isHidden
? "Свернуть описание"
: "Читать полное описание";});}
// Модальное окно описания серии
const episodeDetailsToggle = document.getElementById("episode-details-toggle");
const episodeDescription = document.getElementById("episode-description");
const episodeModalClose = document.getElementById("episode-modal-close");
function closeEpisodeModal() {
if (!episodeDescription) return;
episodeDescription.classList.remove("open");
episodeDescription.hidden = true;
episodeDescription.setAttribute("aria-hidden", "true");
if (episodeDetailsToggle) {
episodeDetailsToggle.setAttribute("aria-expanded", "false");
episodeDetailsToggle.firstChild.textContent = "✧ Открыть содержание серии ";
const span = episodeDetailsToggle.querySelector("span");
if (span) span.textContent = "⌄";
}}
if (episodeDetailsToggle && episodeDescription) {
episodeDetailsToggle.setAttribute("aria-controls", "episode-description");
episodeDetailsToggle.setAttribute("aria-expanded", "false");
episodeDetailsToggle.addEventListener("click", () => {
if (!episodeDescription.hidden) {
closeEpisodeModal();
return;
}
episodeDescription.hidden = false;
episodeDescription.setAttribute("aria-hidden", "false");
episodeDescription.classList.add("open");
episodeDetailsToggle.setAttribute("aria-expanded", "true");
episodeDetailsToggle.firstChild.textContent = "✧ Закрыть содержание серии ";
const span = episodeDetailsToggle.querySelector("span");
if (span) span.textContent = "⌃";
});
}
if (episodeModalClose) {episodeModalClose.addEventListener("click", closeEpisodeModal);}
if (episodeDescription) {episodeDescription.addEventListener("click", event => {
if (event.target === episodeDescription) {closeEpisodeModal();}});}document.addEventListener("keydown", event => {
if (event.key === "Escape") {closeEpisodeModal();}});
// Восстановление последней выбранной серии
const savedEpisode = Number(localStorage.getItem("waterlilyLastEpisode"));
const hasSavedEpisode = Number.isInteger(savedEpisode) && savedEpisode >= 1 && savedEpisode <= 23;
const initialGate = document.getElementById("episode-gate");
if (initialGate) {
initialGate.hidden = hasSavedEpisode;
initialGate.classList.toggle("is-hidden", hasSavedEpisode);
}
if (hasSavedEpisode) {selectEpisode(savedEpisode);}
const episodeSelector = document.querySelector(".episode-selector");
if (episodeSelector) episodeSelector.scrollLeft = 0;





