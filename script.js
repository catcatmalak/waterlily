const people = window.peopleData || [];
const episodes = window.episodesData || [];
const clues = window.cluesData || [];
const story = window.storyData || [];
const theoriesData = window.theoriesData || {};
let activeLocationMap = "town";
let selectedLocationId = null;
const initialPageState = new URLSearchParams(window.location.hash.slice(1));
if (["town","manor"].includes(initialPageState.get("map"))) activeLocationMap = initialPageState.get("map");
selectedLocationId = initialPageState.get("place") || null;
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
cluesGrid.innerHTML = "";
clues.filter(clue => Number(clue.revealEpisode) <= selectedEpisode).forEach(clue => {
const card = createElement("article", "card clue-card");
card.appendChild(createElement("span", "tag", clue.status));
card.appendChild(createElement("h3", "", clue.name));
const details = createElement("div", "clue-details");
details.hidden = true;
details.appendChild(createElement("p", "clue-type", clue.type));
details.appendChild(createElement("p", "", clue.description));
if (clue.relatedPeople && clue.relatedPeople.length) {
details.appendChild(createElement("p", "timeline-people", "Связанные персонажи: " + clue.relatedPeople.join(", ")));
}
const toggle = createElement("button", "clue-expand-button", "Развернуть улику");
toggle.type = "button";
toggle.setAttribute("aria-expanded", "false");
toggle.addEventListener("click", () => {
const opening = details.hidden;
details.hidden = !opening;
toggle.textContent = opening ? "Свернуть улику" : "Развернуть улику";
toggle.setAttribute("aria-expanded", String(opening));
});
card.append(toggle, details);
cluesGrid.appendChild(card);
});
}
function getStorySummary(description) {
const text = String(description || "").trim();
if (!text) return "Подробности события пока не добавлены.";
const firstSentence = text.match(/^.{1,220}?[.!?](?=\s|$)/);
if (firstSentence) return firstSentence[0];
if (text.length <= 190) return text;
return text.slice(0, text.lastIndexOf(" ", 185)) + "…";
}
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
if (!visible.length) {
storyGrid.textContent = "Пока нет доступных записей.";
return;
}
const labels = {
past: "Прошлое",
"past-uncertain": "Прошлое · порядок воспоминаний не установлен",
"after-death": "После гибели Лили",
present: "Возвращение Райли и настоящее"
};
const overviewButton = createElement("button", "story-overview-open", "Кратко о деле · Что уже известно");
overviewButton.type = "button";
overviewButton.setAttribute("aria-haspopup", "dialog");
const overviewModal = createElement("div", "story-overview-modal");
overviewModal.hidden = true;
overviewModal.setAttribute("role", "dialog");
overviewModal.setAttribute("aria-modal", "true");
overviewModal.setAttribute("aria-label", "Кратко о деле");
const modalPanel = createElement("div", "story-overview-modal-panel");
const modalHeader = createElement("div", "story-overview-modal-header");
const modalTitle = createElement("h3", "", "Кратко о деле");
const closeOverview = createElement("button", "story-overview-close", "Закрыть");
closeOverview.type = "button";
closeOverview.setAttribute("aria-label", "Закрыть краткий обзор дела");
modalHeader.append(modalTitle, closeOverview);
modalPanel.append(modalHeader);
modalPanel.appendChild(createElement("p", "story-overview-intro", "Краткий обзор обновляется вместе с выбранной серией и включает только уже открытые события."));
const overviewList = createElement("ol", "story-overview-list");
visible.forEach(event => {
const item = createElement("li", "story-overview-item");
item.appendChild(createElement("strong", "", event.title));
item.appendChild(createElement("span", "", getStorySummary(event.description)));
overviewList.appendChild(item);
});
modalPanel.appendChild(overviewList);
overviewModal.appendChild(modalPanel);
function closeOverviewModal() {
overviewModal.hidden = true;
overviewButton.focus();
}
overviewButton.addEventListener("click", () => { overviewModal.hidden = false; closeOverview.focus(); });
closeOverview.addEventListener("click", closeOverviewModal);
overviewModal.addEventListener("click", event => { if (event.target === overviewModal) closeOverviewModal(); });
overviewModal.addEventListener("keydown", event => { if (event.key === "Escape") closeOverviewModal(); });
storyGrid.append(overviewButton, overviewModal);
const main = createElement("div", "story-events");
const groups = [
{key:"past", title:"Прошлое"},
{key:"past-uncertain", title:"Прошлое — порядок отдельных воспоминаний не установлен"},
{key:"after-death", title:"После гибели Лили"},
{key:"present", title:"Возвращение Райли и настоящее"}
];
let eventNumber = 0;
groups.forEach(group => {
const groupEvents = visible.filter(event => (event.storyPeriod || (event.type === "флешбек" ? "past-uncertain" : "present")) === group.key);
if (!groupEvents.length) return;
const section = createElement("section", "story-period-section");
section.appendChild(createElement("h3", "story-period-heading", group.title));
const list = createElement("div", "story-event-list");
groupEvents.forEach(event => {
eventNumber += 1;
const card = createElement("article", "story-event-card");
const marker = createElement("span", "story-event-marker", String(eventNumber).padStart(2,"0"));
marker.setAttribute("aria-hidden", "true");
const content = createElement("div", "story-event-content");
content.appendChild(createElement("span", "tag", event.type));
content.appendChild(createElement("h4", "", event.title));
if (event.image) { const image = document.createElement("img"); image.className = "story-event-image"; image.src = event.image; image.alt = "Поместье Фэйрчайлдов"; image.loading = "eager"; image.referrerPolicy = "no-referrer"; content.appendChild(image); }
const toggle = createElement("button", "story-expand-button", "Развернуть историю");
const details = createElement("div", "story-event-details");
details.hidden = true;
details.appendChild(createElement("p", "", event.description));
details.appendChild(createElement("span", "tag", "Информация открывается с серии " + event.revealEpisode));
toggle.type = "button";
toggle.setAttribute("aria-expanded", "false");
toggle.addEventListener("click", () => {
const opening = details.hidden;
details.hidden = !opening;
toggle.textContent = opening ? "Свернуть историю" : "Развернуть историю";
toggle.setAttribute("aria-expanded", String(opening));
});
content.append(toggle, details);
card.append(marker, content);
list.appendChild(card);
});
section.appendChild(list);
main.appendChild(section);
});
storyGrid.append(main);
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
const details = createElement("div", "timeline-details");
details.hidden = true;
details.appendChild(createElement("p", "", event.description));
if (event.eventEpisode) details.appendChild(createElement("span", "tag", "Событие: серия " + event.eventEpisode));
if (event.status) details.appendChild(createElement("span", "tag", event.status));
if (event.people && event.people.length) details.appendChild(createElement("p","timeline-people","Связанные персонажи: " + event.people.join(", ")));
if (event.note) details.appendChild(createElement("p", "timeline-note", event.note));
const toggle = createElement("button", "timeline-expand-button", "Развернуть событие");
toggle.type = "button";
toggle.setAttribute("aria-expanded", "false");
toggle.addEventListener("click", () => {
const opening = details.hidden;
details.hidden = !opening;
toggle.textContent = opening ? "Свернуть событие" : "Развернуть событие";
toggle.setAttribute("aria-expanded", String(opening));
});
card.append(toggle, details);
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
if (selectedLook && selectedLook.image) {
const portrait = document.createElement("img");
portrait.className = "people-portrait riley-portrait";
portrait.src = selectedLook.image;
portrait.alt = "Райли — " + selectedLook.label + " внешность";
portrait.loading = "eager";
portrait.referrerPolicy = "no-referrer";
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
portrait.loading = "eager";
portrait.referrerPolicy = "no-referrer";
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
function addCard(parent, item, category) {
const card = createElement("article", "card theory-card");
if (category) card.appendChild(createElement("span", "tag", category));
if (item.status) card.appendChild(createElement("span", "tag", item.status));
card.appendChild(createElement("h3", "", item.title));
const toggle = createElement("button", "theory-expand-button", "Развернуть теорию");
toggle.type = "button";
toggle.setAttribute("aria-expanded", "false");
const details = createElement("div", "theory-details");
details.hidden = true;
if (item.formulation) details.appendChild(createElement("p", "theory-formulation", item.formulation));
if (item.description) details.appendChild(createElement("p", "theory-formulation", item.description));
if (item.arguments) appendList(details, "Аргументы", item.arguments);
if (item.counterarguments) appendList(details, "Контраргументы", item.counterarguments);
if (item.facts) appendList(details, "Что известно", item.facts);
if (item.unknowns) appendList(details, "Что ещё предстоит выяснить", item.unknowns);
if (item.notes) details.appendChild(createElement("p", "", item.notes));
if (item.keyEpisodes && item.keyEpisodes.length) {
const visibleEpisodes = item.keyEpisodes.filter(episode => episode <= selectedEpisode);
if (visibleEpisodes.length) details.appendChild(createElement("span", "tag", "Связанные серии: " + visibleEpisodes.join(", ")));
}
if (item.revealEpisode) details.appendChild(createElement("span", "tag", "Доступно с серии " + item.revealEpisode));
toggle.addEventListener("click", () => {
const opening = details.hidden;
details.hidden = !opening;
toggle.textContent = opening ? "Свернуть теорию" : "Развернуть теорию";
toggle.setAttribute("aria-expanded", String(opening));
});
card.append(toggle, details);
parent.appendChild(card);
}
// Теории
const theories = (theoriesData.theories || []).filter(item => item.revealEpisode <= selectedEpisode);
if (theories.length) {const section = addSection("Теории и версии");theories.forEach(item => {addCard(section, item, item.category);});}
// Открытые вопросы
const questions = (theoriesData.questions || []).filter(item => item.revealEpisode <= selectedEpisode);
if (questions.length) {
const section = addSection("Открытые вопросы");
questions.forEach(item => {
const card = createElement("article", "card theory-card question-card");
card.appendChild(createElement("span", "tag", item.category));
card.appendChild(createElement("h3", "", item.title));
const details = createElement("div", "theory-details");
details.hidden = true;
appendList(details, "Что известно", item.facts);
appendList(details, "Что неизвестно", item.unknowns);
if (item.relatedTheories && item.relatedTheories.length) {
const relatedNames = item.relatedTheories.map(id => (theoriesData.theories || []).find(theory => theory.id === id)).filter(theory => theory && theory.revealEpisode <= selectedEpisode).map(theory => theory.title);
appendList(details, "Связанные теории", relatedNames);
}
if (item.notes) details.appendChild(createElement("p", "", item.notes));
if (item.keyEpisodes) {
const visibleEpisodes = item.keyEpisodes.filter(episode => episode <= selectedEpisode);
if (visibleEpisodes.length) details.appendChild(createElement("span", "tag", "Связанные серии: " + visibleEpisodes.join(", ")));
}
const toggle = createElement("button", "theory-expand-button", "Развернуть материалы");
toggle.type = "button";
toggle.setAttribute("aria-expanded", "false");
toggle.addEventListener("click", () => {
const opening = details.hidden;
details.hidden = !opening;
toggle.textContent = opening ? "Скрыть материалы" : "Развернуть материалы";
toggle.setAttribute("aria-expanded", String(opening));
});
card.append(toggle, details);
section.appendChild(card);
});
}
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
container.appendChild(createElement("span","tag dossier-tag","ДОСЬЕ № WL—READER"));

const profile = createElement("section","dossier-profile");
profile.appendChild(createElement("h3","","Читательский профиль"));
const rows = [
["Последняя прочитанная серия",String(episode).padStart(2,"0")+" / 23"],
["Уровень спойлеров",level],
["Пройдено опросов",completed+" из "+polls.length]
];
rows.forEach(([label,value]) => {
const row = createElement("div","dossier-row");
row.append(createElement("span","",label),createElement("strong","",value));
profile.appendChild(row);
});

const appearance = createElement("section","dossier-appearance");
appearance.appendChild(createElement("h3","riley-look-heading","Внешность Райли"));
appearance.appendChild(createElement("p","dossier-note","Выбери один из четырёх вариантов. Выбор сохранится в этом браузере и будет использоваться в карточке Райли."));
const riley = people.find(person => person.id === "riley-pierce");
const selectedLookId = localStorage.getItem("waterlily-riley-look") || "";
const selectedLook = (riley?.looks || []).find(look => look.id === selectedLookId);
const choices = createElement("div","riley-look-choices");
(riley?.looks || []).forEach(look => {
const choice = document.createElement("button");
choice.type = "button";
choice.className = "riley-look-choice" + (look.id === selectedLookId ? " selected" : "");
choice.setAttribute("aria-pressed",String(look.id === selectedLookId));
if (look.image) {
const image = document.createElement("img");
image.src = look.image;
image.alt = "";
image.loading = "eager";
image.decoding = "async";
choice.append(image);
} else {
choice.appendChild(createElement("span","riley-look-image-placeholder","Фото добавим позже"));
}
choice.appendChild(createElement("span","",look.label));
choice.addEventListener("click",() => {
localStorage.setItem("waterlily-riley-look",look.id);
renderDossier();
render(document.getElementById("search")?.value || "");
});
choices.appendChild(choice);
});
appearance.appendChild(choices);
if (selectedLook) appearance.appendChild(createElement("p","riley-look-selected","Выбрана: " + selectedLook.label));
container.append(profile,appearance);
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
const card = createElement("article", "card document-card");
if (item.category) card.appendChild(createElement("span", "tag", item.category));
card.appendChild(createElement("h3", "", item.title));
const toggle = createElement("button", "theory-expand-button document-expand-button", "Развернуть документ");
toggle.type = "button";
toggle.setAttribute("aria-expanded", "false");
const details = createElement("div", "theory-details document-details");
details.hidden = true;
if (item.episode) details.appendChild(createElement("span", "tag", item.episode));
if (item.discoverer) details.appendChild(createElement("p", "", "Обнаружил: " + item.discoverer));
if (item.status) details.appendChild(createElement("p", "", "Статус: " + item.status));
if (item.description) details.appendChild(createElement("p", "", item.description));
if (Array.isArray(item.details)) appendList(details, "Подробности", item.details);
else if (item.details) details.appendChild(createElement("p", "", item.details));
if (item.note) details.appendChild(createElement("p", "", item.note));
toggle.addEventListener("click", () => {
const opening = details.hidden;
details.hidden = !opening;
toggle.textContent = opening ? "Свернуть документ" : "Развернуть документ";
toggle.setAttribute("aria-expanded", String(opening));
});
card.append(toggle, details);
container.appendChild(card);
});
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
renderLocationMap();
// Поиск персонажей
const searchInput = document.getElementById("search");
if (searchInput) {searchInput.addEventListener("input", event => {render(event.target.value);});}

// Интерактивные карты Уиндроуз-Бей и поместья Фэйрчайлдов
function renderLocationMap() {
 const root = document.getElementById("location-map-root");
 if (!root || !window.locationsData) return;
 const mapData = window.locationsData[activeLocationMap];
 if (!mapData) return;
 const episode = getSelectedEpisode();
 const available = mapData.locations.filter(item => Number(item.episode) <= episode);
 if (!selectedLocationId || !available.some(item => item.id === selectedLocationId)) {
  selectedLocationId = available[0]?.id || null;
 }
 document.querySelectorAll("[data-map-view]").forEach(button => {
  const active = button.dataset.mapView === activeLocationMap;
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", String(active));
 });
 root.innerHTML = "";
 const layout = createElement("div","location-map-layout");
 const visual = createElement("div","location-map-visual");
 const surface = createElement("div","location-map-surface " + (activeLocationMap === "manor" ? "manor-surface" : "town-surface"));
 surface.setAttribute("role","region");
 surface.setAttribute("aria-label",mapData.title + ". Схематическая карта с отметками доступных мест.");
 const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 1000 650");
 svg.setAttribute("class","location-map-drawing");
 svg.setAttribute("aria-hidden","true");
 if (activeLocationMap === "town") {
  svg.innerHTML = `
   <defs>
    <linearGradient id="town-land-wash" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eadfc4"/><stop offset=".48" stop-color="#d8d1ad"/><stop offset="1" stop-color="#c5c6a4"/></linearGradient>
    <linearGradient id="town-sea-wash" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8eb8b2"/><stop offset=".55" stop-color="#a8c9c0"/><stop offset="1" stop-color="#6f9c99"/></linearGradient>
    <pattern id="town-wave" width="54" height="26" patternUnits="userSpaceOnUse"><path d="M2 12q8-6 16 0t16 0t16 0" fill="none" stroke="#f1ead4" stroke-width="1.3" opacity=".55"/></pattern>
    <pattern id="town-paper-grid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#887b5d" stroke-width="1" opacity=".12"/></pattern>
    <pattern id="town-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V8" stroke="#8b8064" stroke-width="1" opacity=".2"/></pattern>
   </defs>
   <rect width="1000" height="650" fill="url(#town-land-wash)"/>
   <rect width="1000" height="650" fill="url(#town-paper-grid)"/>
   <path class="map-water-shape" d="M0 0H194C225 70 168 132 207 208S181 331 224 408 174 540 211 650H0Z" style="fill:url(#town-sea-wash)"/>
   <path d="M0 0H194C225 70 168 132 207 208S181 331 224 408 174 540 211 650H0Z" fill="url(#town-wave)" opacity=".8"/>
   <path d="M228 70q38 25 15 67t18 70M231 250q34 23 8 58t22 66M235 450q32 22 5 54t20 65" fill="none" stroke="#f5ecd4" stroke-width="5" opacity=".5"/>
   <path class="map-coast-shadow" d="M184 0C215 76 159 131 198 210S172 331 215 408 165 541 202 650"/>
   <path class="map-coastline" d="M194 0C225 70 168 132 207 208S181 331 224 408 174 540 211 650"/>
   <path class="map-contour" d="M260 40C350 15 430 35 495 88S640 140 735 108 900 78 970 118M252 62C340 40 430 58 492 110S640 162 738 132 900 102 982 143M270 555C370 510 450 530 520 570S690 620 790 585 900 550 980 580"/>
   <path class="map-contour" d="M300 190C365 150 420 165 468 205S570 245 625 215 760 170 825 200M310 210C370 175 420 188 465 226S570 265 630 238 760 192 830 222"/>
   <path class="map-road" d="M390 -25C420 100 380 160 500 245S620 360 550 470 510 570 610 680"/>
   <path class="map-road-center" d="M390 -25C420 100 380 160 500 245S620 360 550 470 510 570 610 680"/>
   <path class="map-road map-road-secondary" d="M255 180C390 220 520 190 690 250S850 340 1030 320"/>
   <path class="map-road-center" d="M255 180C390 220 520 190 690 250S850 340 1030 320" opacity=".38"/>
   <path class="map-road map-road-secondary" d="M320 480C450 420 660 450 820 560"/>
   <path class="map-road-center" d="M320 480C450 420 660 450 820 560" opacity=".38"/>
   <path class="map-river" d="M900 -20C840 90 910 170 840 260S900 410 820 520 850 610 790 680"/>
   <path class="map-river-edge" d="M900 -20C840 90 910 170 840 260S900 410 820 520 850 610 790 680"/>
   <g class="map-town-blocks">
    <path d="M350 270l45-17 20 32-44 20zM410 300l42-16 20 33-43 18zM460 340l40-14 18 31-40 16zM600 290l48-15 17 34-48 18zM665 325l42-15 20 33-43 18zM720 385l45-16 18 34-45 18zM350 390l40-15 17 30-42 17zM405 440l42-16 18 32-43 17zM650 475l44-17 19 32-44 18z"/>
   </g>
   <g class="map-woodland">
    <path d="M760 75q25-35 50 0q28-28 48 10q30-18 46 18q-15 28-45 17q-28 25-53 2q-31 13-46-17z"/>
    <path d="M280 535q25-30 47-3q28-23 45 12q-10 26-40 20q-26 20-48-4q-22 4-28-14z"/>
   </g>
   <g class="map-tree-dots"><circle cx="790" cy="93" r="7"/><circle cx="825" cy="112" r="6"/><circle cx="856" cy="91" r="8"/><circle cx="885" cy="118" r="6"/><circle cx="316" cy="544" r="6"/><circle cx="345" cy="562" r="7"/><circle cx="370" cy="541" r="5"/></g>
   <text x="55" y="315" class="map-svg-label map-water-label">ПОБЕРЕЖЬЕ</text>
   <text x="505" y="112" class="map-svg-label">УИНДРОУЗ-БЕЙ</text>
   <text x="300" y="160" class="map-svg-small">СЕВЕРНЫЕ УТЁСЫ</text>
   <text x="720" y="610" class="map-svg-small">ПРИБРЕЖНЫЕ ДОРОГИ</text>
   <text x="265" y="625" class="map-svg-small">АТЛАС МЕСТНОСТИ · УСЛОВНАЯ СХЕМА</text>
  `;
 } else {
  svg.innerHTML = `
   <defs>
    <linearGradient id="manor-meadow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9d8b2"/><stop offset=".5" stop-color="#b9c49c"/><stop offset="1" stop-color="#a9b894"/></linearGradient>
    <linearGradient id="manor-roof-wash" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9b8064"/><stop offset="1" stop-color="#665b4c"/></linearGradient>
    <radialGradient id="manor-flower"><stop offset="0" stop-color="#f0d7b4"/><stop offset=".55" stop-color="#d4a9a0"/><stop offset="1" stop-color="#b27e83"/></radialGradient>
    <pattern id="manor-paper-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#887b5d" stroke-width="1" opacity=".13"/></pattern>
    <pattern id="manor-garden-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#71806a" stroke-width="1" opacity=".2"/></pattern>
   </defs>
   <rect width="1000" height="650" fill="#e1d6b8"/>
   <rect width="1000" height="650" fill="url(#manor-paper-grid)"/>
   <path class="map-estate-boundary" d="M70 65Q480 35 920 65L950 570Q520 615 70 590Z"/>
   <path class="map-manor-lawn" style="fill:url(#manor-meadow)" d="M110 100Q270 55 380 115T650 95Q850 90 895 220L900 480Q760 575 570 540T160 555Q95 400 110 100Z"/>
   <path class="map-garden-bed" d="M130 125Q270 75 370 135T640 120Q830 115 870 225L875 455Q760 525 575 505T180 520Q125 390 130 125Z"/>
   <path class="map-garden-path" d="M500 320C420 250 300 230 190 300S160 450 270 490 440 450 500 390"/>
   <path class="map-garden-path" d="M540 320C660 250 780 250 840 330S800 470 680 500 560 440 540 390"/>
   <path class="map-garden-path" d="M500 310L500 120M540 350L830 350M500 390L500 540"/>
   <path class="map-garden-path" d="M185 165Q310 205 365 250M635 410Q735 465 835 485"/>
   <g class="map-manor-trees"><circle cx="160" cy="170" r="22"/><circle cx="205" cy="145" r="17"/><circle cx="250" cy="170" r="20"/><circle cx="800" cy="150" r="23"/><circle cx="850" cy="190" r="17"/><circle cx="830" cy="470" r="22"/><circle cx="770" cy="510" r="18"/><circle cx="240" cy="480" r="20"/><circle cx="180" cy="440" r="16"/></g>
   <rect class="map-building" x="380" y="230" width="260" height="170" rx="3"/>
   <rect class="map-building-detail" x="405" y="250" width="210" height="130" rx="2"/>
   <path class="map-house-roof" d="M380 230L510 170 640 230Z"/>
   <path class="map-house-wing" d="M445 270H575V360H445Z"/>
   <path class="map-house-door" d="M493 360V315Q510 290 527 315V360Z"/>
   <rect class="map-guest-house" x="130" y="390" width="100" height="65" rx="2"/>
   <g fill="url(#manor-flower)" stroke="#9e7b6d" stroke-width="1" opacity=".9"><circle cx="290" cy="145" r="7"/><circle cx="315" cy="155" r="6"/><circle cx="340" cy="145" r="7"/><circle cx="700" cy="160" r="7"/><circle cx="725" cy="172" r="6"/><circle cx="750" cy="160" r="7"/><circle cx="300" cy="500" r="7"/><circle cx="325" cy="510" r="6"/><circle cx="350" cy="500" r="7"/></g>
   <g fill="none" stroke="#7b8d6d" stroke-width="2" opacity=".7"><path d="M270 130q38-20 78 0M680 145q38-20 78 0M280 485q38-20 78 0"/></g>
   <path d="M710 390q30-18 60 0t60 0" fill="none" stroke="#e6f0df" stroke-width="3" opacity=".7"/>
   <ellipse class="map-pool" cx="790" cy="395" rx="55" ry="30"/>
   <text x="510" y="210" text-anchor="middle" class="map-svg-label">ГЛАВНЫЙ ДОМ</text>
   <text x="510" y="345" text-anchor="middle" class="map-svg-small">ПОМЕСТЬЕ</text>
   <text x="100" y="115" class="map-svg-small">УСЛОВНАЯ ГРАНИЦА ТЕРРИТОРИИ</text>
   <text x="710" y="555" class="map-svg-small">СХЕМА · НЕ АРХИТЕКТУРНЫЙ ПЛАН</text>
  `;
 }
 surface.appendChild(svg);
 const mapTitle = createElement("div","location-map-heading");
 mapTitle.append(createElement("strong","",mapData.title),createElement("span","",mapData.subtitle));
 surface.appendChild(mapTitle);
 available.forEach((item,index) => {
  const pin = createElement("button","location-map-pin" + (item.id === selectedLocationId ? " selected" : ""),String(index+1).padStart(2,"0"));
  pin.type = "button";
  pin.style.left = item.x + "%";
  pin.style.top = item.y + "%";
  pin.setAttribute("aria-label","Открыть место: " + item.title);
  pin.setAttribute("aria-pressed",String(item.id === selectedLocationId));
  pin.addEventListener("click",() => {selectedLocationId = item.id;renderLocationMap();syncPageState("locations-map");});
  surface.appendChild(pin);
 });
 const mapFooter = createElement("div","location-map-footer","ОТМЕТКИ ПОЯВЛЯЮТСЯ ПО МЕРЕ ОТКРЫТИЯ СЕРИЙ");
 surface.appendChild(mapFooter);
 visual.appendChild(surface);
 visual.appendChild(createElement("p","location-map-note",mapData.note));
 const sidebar = createElement("aside","location-map-sidebar");
 sidebar.appendChild(createElement("h3","","Места на карте"));
 const list = createElement("div","location-map-list");
 available.forEach((item,index) => {
  const button = createElement("button","location-map-list-item" + (item.id === selectedLocationId ? " selected" : ""));
  button.type = "button";
  button.append(createElement("span","location-map-list-number",String(index+1).padStart(2,"0")),createElement("span","location-map-list-title",item.title),createElement("span","location-map-list-arrow","↗"));
  button.setAttribute("aria-pressed",String(item.id === selectedLocationId));
  button.addEventListener("click",() => {selectedLocationId = item.id;renderLocationMap();syncPageState("locations-map");});
  list.appendChild(button);
 });
 sidebar.appendChild(list);
 const selected = available.find(item => item.id === selectedLocationId);
 const detail = createElement("article","location-map-detail");
 if (selected) {
  detail.appendChild(createElement("span","tag",selected.kind + " · впервые открывается с " + selected.episode + " серии"));
  detail.appendChild(createElement("h3","",selected.title));
  detail.appendChild(createElement("p","",selected.description));
  detail.appendChild(createElement("p","location-map-detail-note",selected.details));
  detail.appendChild(createElement("span","location-map-certainty",selected.status));
 } else {
  detail.appendChild(createElement("p","","Для этой серии пока нет открытых отметок на карте."));
 }
 sidebar.appendChild(detail);
 if (mapData.offMap?.length) {
  const offMap = createElement("div","location-map-unplaced");
  offMap.appendChild(createElement("h4","","Упоминается, но не нанесено"));
  mapData.offMap.forEach(item => {
   offMap.appendChild(createElement("strong","",item.title));
   offMap.appendChild(createElement("p","",item.description));
  });
  sidebar.appendChild(offMap);
 }
 layout.append(visual,sidebar);
 root.appendChild(layout);
}
document.querySelectorAll("[data-map-view]").forEach(button => {
 button.addEventListener("click",() => {
  activeLocationMap = button.dataset.mapView;
  selectedLocationId = null;
  renderLocationMap();
  syncPageState("locations-map");
 });
});

// Единый переход между внутренними страницами архива
function syncPageState(panelId) {
 const activePanel = panelId || document.querySelector(".panel.active")?.id || "home";
 const params = new URLSearchParams();
 params.set("panel", activePanel);
 if (activePanel === "locations-map" || activePanel === "clue-map") {
  params.set("map", activeLocationMap);
  if (activePanel === "locations-map" && selectedLocationId) params.set("place", selectedLocationId);
 }
 history.replaceState(null, "", window.location.pathname + window.location.search + "#" + params.toString());
}
function showPanel(panelId) {
 document.querySelectorAll(".main-nav button").forEach(item => item.classList.remove("active"));
 document.querySelectorAll(".panel").forEach(panel => panel.classList.remove("active"));
 const page = document.getElementById(panelId);
 if (!page) return;
 page.classList.add("active");
 const navButton = document.querySelector('.main-nav button[data-tab="' + panelId + '"]');
 if (navButton) navButton.classList.add("active");
 syncPageState(panelId);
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
renderDocuments();
renderLocationMap();
syncPageState();}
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
const requestedPanel = initialPageState.get("panel");
if (requestedPanel && document.getElementById(requestedPanel)?.classList.contains("panel")) {
 if (requestedPanel === "locations-map" && window.locationsData?.[activeLocationMap]) {
  const validPlace = window.locationsData[activeLocationMap].locations.some(item => item.id === selectedLocationId && Number(item.episode) <= getSelectedEpisode());
  if (!validPlace) selectedLocationId = null;
  renderLocationMap();
 }
 showPanel(requestedPanel);
}
const episodeSelector = document.querySelector(".episode-selector");
if (episodeSelector) episodeSelector.scrollLeft = 0;





