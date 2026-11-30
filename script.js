const people = window.peopleData || [];
const episodes = window.episodesData || [];
const clues = window.cluesData || [];
const story = window.storyData || [];
const theoriesData = window.theoriesData || {};
const easterEggs = window.easterEggsData || [];
let activeLocationMap = "town";
let selectedLocationId = null;
const initialPageState = new URLSearchParams(window.location.hash.slice(1));
if (["town","manor"].includes(initialPageState.get("map"))) activeLocationMap = initialPageState.get("map");
selectedLocationId = initialPageState.get("place") || null;
const grid = document.getElementById("peopleGrid");
const cluesGrid = document.getElementById("clues-container");
const clueMapRoot = document.getElementById("clue-map-root");
let selectedClueId = null;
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
const card = createElement("article", "card clue-card has-expand-indicator");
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
card.classList.toggle("is-expanded", opening);
});
card.append(toggle, details);
cluesGrid.appendChild(card);
});
}
function renderClueMap() {
 if (!clueMapRoot) return;
 const episode = getSelectedEpisode();
 const available = clues
  .filter(clue => Number(clue.revealEpisode) <= episode)
  .sort((a,b) => Number(a.firstEpisode)-Number(b.firstEpisode) || Number(a.revealEpisode)-Number(b.revealEpisode));
 clueMapRoot.innerHTML = "";
 const shell = createElement("div","clue-board-shell");
 const boardTop = createElement("div","clue-board-topline");
 const boardTitle = createElement("div","clue-board-caption");
 boardTitle.appendChild(createElement("span","clue-board-kicker","АРХИВ РАССЛЕДОВАНИЯ · ДОСКА МАТЕРИАЛОВ"));
 boardTitle.appendChild(createElement("h3","","Собранные улики"));
 boardTitle.appendChild(createElement("p","","Каждая отметка открывает отдельный материал дела."));
 const count = createElement("div","clue-board-count");
 count.appendChild(createElement("strong","",String(available.length).padStart(2,"0")));
 count.appendChild(createElement("span","","ИЗ " + String(clues.length).padStart(2,"0") + " МАТЕРИАЛОВ"));
 boardTop.append(boardTitle,count);
 shell.appendChild(boardTop);
 if (!available.length) {
  const empty = createElement("div","clue-board-empty");
  empty.appendChild(createElement("span","clue-board-empty-mark","✧"));
  empty.appendChild(createElement("h3","","Пока нет открытых материалов"));
  empty.appendChild(createElement("p","","Первые улики появятся по мере прохождения истории."));
  shell.appendChild(empty);
  clueMapRoot.appendChild(shell);
  return;
 }
 if (!available.some(item => item.id === selectedClueId)) selectedClueId = available[0].id;
 const board = createElement("div","clue-board-surface");
 const boardStamp = createElement("div","clue-board-stamp");
 boardStamp.appendChild(createElement("span","","W.B."));
 boardStamp.appendChild(createElement("small","","CASE FILE"));
 board.appendChild(boardStamp);
 const pinGrid = createElement("div","clue-board-grid");
 available.forEach((item,index) => {
  const card = createElement("button","clue-evidence-card clue-kind-" + String(item.type || "other").toLowerCase().replace(/[^a-zа-яё0-9]+/gi,"-") + (item.id === selectedClueId ? " selected" : ""));
  card.type = "button";
  card.setAttribute("aria-pressed",String(item.id === selectedClueId));
  card.setAttribute("aria-label","Открыть улику: " + item.name);
  card.appendChild(createElement("span","clue-evidence-pin",""));
  const meta = createElement("span","clue-evidence-meta");
  meta.append(createElement("span","clue-evidence-number","МАТЕРИАЛ № " + String(index+1).padStart(2,"0")),createElement("span","clue-evidence-episode","СЕРИЯ " + item.firstEpisode));
  card.appendChild(meta);
  card.appendChild(createElement("strong","clue-evidence-name",item.name));
  card.appendChild(createElement("span","clue-evidence-type",item.type));
  card.appendChild(createElement("span","clue-evidence-open","ИЗУЧИТЬ МАТЕРИАЛ ↗"));
  card.addEventListener("click",() => {selectedClueId = item.id;renderClueMap();if(window.matchMedia("(max-width: 760px)").matches){clueMapRoot.querySelector(".clue-evidence-detail")?.classList.add("mobile-open");}});
  pinGrid.appendChild(card);
 });
 board.appendChild(pinGrid);
 const boardNote = createElement("p","clue-board-note","Материалы расположены по серии первого появления. Линии между уликами не проставляются автоматически: совпадение связанных персонажей само по себе не доказывает прямую связь.");
 board.appendChild(boardNote);
 shell.appendChild(board);
 const selected = available.find(item => item.id === selectedClueId);
 const detail = createElement("article","clue-evidence-detail");
 const closeDetail = createElement("button","clue-evidence-detail-close","Закрыть ×");
 closeDetail.type = "button";
 closeDetail.addEventListener("click",() => detail.classList.remove("mobile-open"));
 detail.appendChild(closeDetail);
 const detailHead = createElement("div","clue-evidence-detail-head");
 detailHead.appendChild(createElement("span","clue-evidence-detail-kicker","ВЫБРАННЫЙ МАТЕРИАЛ"));
 detailHead.appendChild(createElement("span","clue-evidence-detail-status",selected.status));
 detail.appendChild(detailHead);
 detail.appendChild(createElement("h3","",selected.name));
 const facts = createElement("div","clue-evidence-facts");
 facts.append(createElement("span","","Тип: " + selected.type),createElement("span","","Первое появление: серия " + selected.firstEpisode),createElement("span","","Раскрытие: серия " + selected.revealEpisode));
 detail.appendChild(facts);
 detail.appendChild(createElement("p","clue-evidence-description",selected.description));
 if (selected.relatedPeople?.length) {
  const people = createElement("div","clue-evidence-people");
  people.appendChild(createElement("span","","СВЯЗАННЫЕ ПЕРСОНАЖИ"));
  selected.relatedPeople.forEach(person => people.appendChild(createElement("span","clue-evidence-person",person)));
  detail.appendChild(people);
 }
 shell.appendChild(detail);
 clueMapRoot.appendChild(shell);
}
function getStorySummary(description) {
const text = String(description || "").trim();
if (!text) return "Подробности события пока не добавлены.";
const firstSentence = text.match(/^.{1,220}?[.!?](?=\s|$)/);
if (firstSentence) return firstSentence[0];
if (text.length <= 190) return text;
return text.slice(0, text.lastIndexOf(" ", 185)) + "…";
}
function renderStory(){
 const root=document.getElementById("story-container");if(!root)return;
 const episode=getSelectedEpisode(),allLines=window.storyLinesData||[];
 const lines=allLines.filter(line=>{
  const firstChapter=(line.chapters||[]).reduce((min,ch)=>Math.min(min,Number(ch.episode)||Infinity),Infinity);
  return firstChapter<=episode;
 });
 root.innerHTML="";
 if(!lines.length){root.textContent="Пока нет доступных сюжетных линий.";return;}
 lines.forEach((line,lineIndex)=>{
  const card=createElement("article","story-line-card");
  card.appendChild(createElement("span","story-line-index",String(lineIndex+1).padStart(2,"0")));
  card.appendChild(createElement("span","tag",line.category));
  card.appendChild(createElement("h3","",line.title));
  card.appendChild(createElement("p","story-line-summary",line.summary));
  const btn=createElement("button","story-expand-button","Развернуть историю");
  btn.type="button";
  btn.setAttribute("aria-expanded","false");
  const details=createElement("div","story-line-details");
  details.hidden=true;
  (line.chapters||[])
   .filter(ch=>Number(ch.episode)<=episode)
   .sort((a,b)=>Number(a.episode)-Number(b.episode))
   .forEach(ch=>{
    const part=createElement("article","story-line-chapter");
    part.appendChild(createElement("span","tag","Серия "+ch.episode));
    part.appendChild(createElement("h4","",ch.title));
    part.appendChild(createElement("p","",ch.text));
    details.appendChild(part);
   });
  btn.addEventListener("click",()=>{
   const opening=details.hidden;
   details.hidden=!opening;
   card.classList.toggle("is-expanded",opening);
   btn.textContent=opening?"Свернуть историю":"Развернуть историю";
   btn.setAttribute("aria-expanded",String(opening));
  });
  card.append(btn,details);
  root.appendChild(card);
 });
}
function renderTimeline() {
const timelineContainer = document.getElementById("timeline-container");
if (!timelineContainer) return;
const selectedEpisode = getSelectedEpisode();
const investigationIds=new Set(["now-04","now-09","now-10","now-11","now-12","now-17","now-18","now-20","now-25","now-26","now-27","now-31","now-32","now-33","now-34","now-35","now-36","now-38","now-40","now-41","now-42","now-44","now-45","now-46","now-47","now-48","now-49","now-53","now-54","now-60","now-63","now-64","now-65","now-66","now-69","now-70","now-72","open-01","open-02","open-03","open-07","open-08"]);
const events=(window.timelineData||[]).filter(event=>investigationIds.has(event.id)&&Number(event.revealEpisode)<=selectedEpisode);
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
const card = createElement("article", "card timeline-card has-expand-indicator");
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
card.classList.toggle("is-expanded", opening);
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
const card = createElement("article", "card people-card has-expand-indicator");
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
card.classList.toggle("is-expanded", isOpening);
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
const card = createElement("article", "card theory-card has-expand-indicator");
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
card.classList.toggle("is-expanded", opening);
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
const card = createElement("article", "card theory-card question-card has-expand-indicator");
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
card.classList.toggle("is-expanded", opening);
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
const polls = theoriesData.polls || [];
const visiblePolls = polls.filter(item => item.revealEpisode <= episode);
const completedPolls = visiblePolls.filter(item => localStorage.getItem("waterlily-poll-"+item.id) !== null).length;
const availablePeople = people.filter(person => (person.firstEpisode || 1) <= episode);
const availableClues = clues.filter(item => item.revealEpisode <= episode);
const allDocuments = window.documentsData || [];
const availableDocuments = allDocuments.filter(item => {
const match = String(item.episode || "").match(/(?:1x)?(\d{1,2})/);
return !match || Number(match[1]) <= episode;
});
const theories = (theoriesData.theories || []).filter(item => item.revealEpisode <= episode);
const level = episode <= 7 ? "Светлая зона" : episode <= 15 ? "Глубокая вода" : "Запертая библиотека";
const getStored = key => { try { return localStorage.getItem(key) || ""; } catch(error) { return ""; } };
const setStored = (key,value) => { try { localStorage.setItem(key,value); return true; } catch(error) { return false; } };
const createdKey = "waterlily-reader-created";
let created = getStored(createdKey);
if (!created) {
created = new Date().toLocaleDateString("ru-RU",{day:"2-digit",month:"long",year:"numeric"});
setStored(createdKey,created);
}
container.innerHTML = "";
container.classList.add("dossier-card");
const masthead = createElement("div","dossier-masthead");
masthead.append(createElement("span","dossier-tag tag","ЛИЧНОЕ ДЕЛО · WL—READER"),createElement("span","dossier-file-number","АРХИВ ЧИТАТЕЛЯ / 001"));
const mastheadTitle = createElement("div","dossier-masthead-title");
mastheadTitle.append(createElement("span","dossier-kicker","PRIVATE READER RECORD"),createElement("h3","","Личное дело читателя"),createElement("p","","Записи, наблюдения и отметки по мере изучения дела «Водяная Лилия»."));
masthead.appendChild(mastheadTitle);
container.appendChild(masthead);

const spread = createElement("div","dossier-spread");
const passport = createElement("section","dossier-section dossier-passport");
passport.append(createElement("span","dossier-section-kicker","01 / IDENTIFICATION"),createElement("h3","","Паспорт читателя"));
const passportRows = [
["Номер дела","WL—READER / 001"],
["Дата открытия",created],
["Последняя прочитанная серия",String(episode).padStart(2,"0")+" / 23"],
["Уровень доступа",level]
];
passportRows.forEach(([label,value]) => {
const row=createElement("div","dossier-row");
row.append(createElement("span","",label),createElement("strong","",value));
passport.appendChild(row);
});
const progress = createElement("div","dossier-progress");
const progressHead=createElement("div","dossier-progress-head");
progressHead.append(createElement("span","","Путь по истории"),createElement("strong","",Math.round(episode/23*100)+"%"));
const progressTrack=createElement("div","dossier-progress-track");
const progressFill=createElement("span","dossier-progress-fill");
progressFill.style.width=(episode/23*100)+"%";
progressTrack.appendChild(progressFill);
progress.append(progressHead,progressTrack,createElement("small","","Отмечено "+episode+" из 23 серий"));
passport.appendChild(progress);

const statistics = createElement("section","dossier-section dossier-statistics");
statistics.append(createElement("span","dossier-section-kicker","02 / CASE ACTIVITY"),createElement("h3","","Статистика расследования"));
const statsGrid=createElement("div","dossier-stats-grid");
[
[availablePeople.length,"Персонажей открыто"],
[availableClues.length,"Материалов доступно"],
[availableDocuments.length,"Документов в архиве"],
[completedPolls+" / "+visiblePolls.length,"Опросов пройдено"]
].forEach(([value,label])=>{
const tile=createElement("div","dossier-stat-tile");
tile.append(createElement("strong","",String(value)),createElement("span","",label));
statsGrid.appendChild(tile);
});
statistics.appendChild(statsGrid);

const notes = createElement("section","dossier-section dossier-notebook");
notes.append(createElement("span","dossier-section-kicker","03 / FIELD NOTES"),createElement("h3","","Личный блокнот"),createElement("p","dossier-note","Записывай наблюдения, догадки и вопросы. Эти заметки сохраняются только в этом браузере."));
const notebook=document.createElement("textarea");
notebook.className="dossier-notebook-input";
notebook.rows=7;
notebook.maxLength=8000;
notebook.placeholder="Что показалось подозрительным? Какие детали не сходятся? Кому ты пока доверяешь — и почему?";
notebook.value=getStored("waterlily-reader-notes");
const noteStatus=createElement("span","dossier-save-status","Заметки сохраняются автоматически.");
notebook.addEventListener("input",()=>{
const ok=setStored("waterlily-reader-notes",notebook.value);
noteStatus.textContent=ok?"Сохранено в этом браузере.":"Не удалось сохранить заметку в этом браузере.";
});
notes.append(notebook,noteStatus);

const collection = createElement("section","dossier-section dossier-collection");
collection.append(createElement("span","dossier-section-kicker","04 / ARCHIVE SEALS"),createElement("h3","","Коллекция отметок"),createElement("p","dossier-note","Печати появляются за реальные действия в архиве. Закрытые достижения пока остаются под грифом."));
const achievements=[
{id:"first-record",title:"Первая запись",desc:"Личное дело заведено.",unlocked:true,seal:"I"},
{id:"deep-reader",title:"Глубже в историю",desc:"Открыто не менее 10 серий.",unlocked:episode>=10,seal:"II"},
{id:"witness-list",title:"Круг свидетелей",desc:"Открыто не менее 10 персонажей.",unlocked:availablePeople.length>=10,seal:"III"},
{id:"evidence-reader",title:"Внимательный исследователь",desc:"Доступно не менее 8 материалов расследования.",unlocked:availableClues.length>=8,seal:"IV"},
{id:"archive-keeper",title:"Хранитель архива",desc:"Изучено не менее 8 документов.",unlocked:availableDocuments.length>=8,seal:"V"},
{id:"voice-heard",title:"Собственное мнение",desc:"Сохранён ответ хотя бы в одном опросе.",unlocked:completedPolls>=1,seal:"VI"},
{id:"all-polls",title:"Голос читателя",desc:"Пройдены все доступные опросы.",unlocked:visiblePolls.length>0&&completedPolls===visiblePolls.length,seal:"VII"},
{id:"portrait-choice",title:"Личный штрих",desc:"Выбран образ Райли.",unlocked:!!getStored("waterlily-riley-look"),seal:"VIII"},
{id:"final-file",title:"Дело прочитано",desc:"Отмечена 23-я серия.",unlocked:episode>=23,seal:"IX"}
];
const achievementGrid=createElement("div","dossier-achievements");
achievements.forEach(item=>{
const badge=createElement("article","dossier-achievement"+(item.unlocked?" unlocked":" locked"));
badge.append(createElement("span","dossier-achievement-seal",item.unlocked?"✦":"·"),createElement("strong","",item.title),createElement("small","",item.desc),createElement("em","",item.unlocked?"ОТМЕТКА ПОЛУЧЕНА":"ЗАПИСЬ ЗАКРЫТА"));
achievementGrid.appendChild(badge);
});
collection.appendChild(achievementGrid);

const preferences = createElement("section","dossier-section dossier-preferences");
preferences.append(createElement("span","dossier-section-kicker","05 / PERSONAL INDEX"),createElement("h3","","Личные ориентиры"));
const riley=people.find(person=>person.id==="riley-pierce");
const selectedLookId=getStored("waterlily-riley-look");
const selectedLook=(riley?.looks||[]).find(look=>look.id===selectedLookId);
preferences.append(createElement("h4","","Образ Райли"));
preferences.appendChild(createElement("p","dossier-note","Выбери один из четырёх вариантов. Он сохранится в этом браузере и будет использоваться в карточке Райли."));
const choices=createElement("div","riley-look-choices");
(riley?.looks||[]).forEach(look=>{
const choice=document.createElement("button");
choice.type="button";
choice.className="riley-look-choice"+(look.id===selectedLookId?" selected":"");
choice.setAttribute("aria-pressed",String(look.id===selectedLookId));
if(look.image){const image=document.createElement("img");image.src=look.image;image.alt="";image.loading="eager";image.decoding="async";choice.appendChild(image);}
choice.appendChild(createElement("span","",look.label));
choice.addEventListener("click",()=>{setStored("waterlily-riley-look",look.id);renderDossier();render(document.getElementById("search")?.value||"");});
choices.appendChild(choice);
});
preferences.appendChild(choices);

function openPreferencePicker(kind) {
 const isPerson=kind==="person";
 const key=isPerson?"waterlily-favorite-person":"waterlily-reader-theory";
 const items=isPerson?availablePeople:theories;
 const selectedValue=getStored(key);
 const overlay=createElement("div","dossier-picker-overlay");
 overlay.setAttribute("role","presentation");
 const dialog=createElement("section","dossier-picker-dialog");
 dialog.setAttribute("role","dialog");
 dialog.setAttribute("aria-modal","true");
 dialog.setAttribute("aria-labelledby","dossier-picker-title");
 const header=createElement("div","dossier-picker-header");
 const heading=createElement("div","dossier-picker-heading");
 heading.append(createElement("span","dossier-picker-kicker",isPerson?"PERSONAL INDEX / PEOPLE":"PERSONAL INDEX / THEORY"));
 heading.appendChild(createElement("h3","",isPerson?"Выбери любимого персонажа":"Выбери главную версию"));
 heading.appendChild(createElement("p","",isPerson?"Все персонажи, доступные на выбранной серии.":"Теории, которые уже открыты на выбранной серии."));
 const close=createElement("button","dossier-picker-close","×");
 close.type="button";close.setAttribute("aria-label","Закрыть окно выбора");
 close.addEventListener("click",()=>overlay.remove());
 header.append(heading,close);
 const actions=createElement("div","dossier-picker-actions");
 const reset=createElement("button","dossier-picker-reset","Сбросить выбор");
 reset.type="button";
 reset.addEventListener("click",()=>{setStored(key,"");overlay.remove();renderDossier();});
 actions.appendChild(reset);
 const grid=createElement("div","dossier-picker-grid"+(isPerson?" people-picker-grid":" dossier-picker-theory-grid"));
 items.forEach(item=>{
  const id=isPerson?item.id:item.id;
  const title=isPerson?item.name:item.title;
  const card=createElement("button","dossier-picker-card"+(id===selectedValue?" selected":""));
  card.type="button";card.setAttribute("aria-pressed",String(id===selectedValue));
  if(isPerson&&Array.isArray(item.looks)&&item.looks.length){
   const selectedLookId=getStored("waterlily-riley-look");
   const selectedLook=item.looks.find(look=>look.id===selectedLookId)||item.looks[0];
   const image=document.createElement("img");
   image.className="dossier-picker-selected-portrait";
   image.src=selectedLook.image;
   image.alt="Райли — "+selectedLook.label+" внешность";
   image.title=selectedLook.label;
   image.loading="lazy";
   image.decoding="async";
   card.appendChild(image);
  } else if(isPerson&&item.image){
   const image=document.createElement("img");image.src=item.image;image.alt="";image.loading="lazy";image.decoding="async";card.appendChild(image);
  } else if(isPerson) {
   card.appendChild(createElement("span","dossier-picker-monogram",String(title||"?").trim().slice(0,1).toUpperCase()));
  } else {
   card.appendChild(createElement("span","dossier-picker-theory-mark","✧"));
  }
  const copy=createElement("span","dossier-picker-copy");
  copy.appendChild(createElement("strong","",title));
  if(isPerson){
   copy.appendChild(createElement("small","",item.role||"Персонаж"));
  } else {
   copy.appendChild(createElement("small","",item.category||item.status||"Версия читателя"));
   const summary=String(item.formulation||item.description||"").trim();
   if(summary) copy.appendChild(createElement("span","dossier-picker-summary",summary.length>145?summary.slice(0,142).trim()+"…":summary));
  }
  card.appendChild(copy);
  if(id===selectedValue)card.appendChild(createElement("span","dossier-picker-current","ВЫБРАНО"));
  card.addEventListener("click",()=>{setStored(key,id);overlay.remove();renderDossier();});
  grid.appendChild(card);
 });
 if(!items.length)grid.appendChild(createElement("p","dossier-picker-empty","Пока нет доступных вариантов."));
 dialog.append(header,grid,actions);
 overlay.appendChild(dialog);
 overlay.addEventListener("click",event=>{if(event.target===overlay)overlay.remove();});
 document.body.appendChild(overlay);
 close.focus();
}
function addPreferencePicker(kind,title,subtitle,selectedTitle,selectedMeta) {
 const block=createElement("div","dossier-picker-field");
 block.appendChild(createElement("span","dossier-picker-label",title));
 const button=createElement("button","dossier-picker-trigger");
 button.type="button";
 button.appendChild(createElement("span","dossier-picker-trigger-copy"));
 const copy=button.querySelector(".dossier-picker-trigger-copy");
 copy.append(createElement("strong","",selectedTitle||"Пока не выбрано"),createElement("small","",selectedMeta||subtitle));
 button.appendChild(createElement("span","dossier-picker-trigger-icon","⌕"));
 button.addEventListener("click",()=>openPreferencePicker(kind));
 block.appendChild(button);
 return block;
}
const favoriteId=getStored("waterlily-favorite-person");
const favorite=availablePeople.find(person=>person.id===favoriteId);
preferences.appendChild(addPreferencePicker("person","Любимый персонаж","Открыть архив персонажей",favorite?.name,favorite?.role));
const theoryId=getStored("waterlily-reader-theory");
const favoriteTheory=theories.find(item=>item.id===theoryId);
preferences.appendChild(addPreferencePicker("theory","Главная версия читателя","Открыть список теорий",favoriteTheory?.title,favoriteTheory?.category||favoriteTheory?.status));
const preferenceNote=createElement("p","dossier-save-status","Выбранные ориентиры сохраняются в этом браузере.");
preferences.appendChild(preferenceNote);
spread.append(passport,statistics,notes,collection,preferences);
container.appendChild(spread);
renderEasterEggDossierSummary();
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
const card = createElement("article", "card document-card has-expand-indicator");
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
card.classList.toggle("is-expanded", opening);
});
card.append(toggle, details);
container.appendChild(card);
});
if (!documents.length) {container.textContent = "В архиве пока нет документов.";}}

/* Интерактивная коллекция пасхалок */
function getFoundEasterEggs() {
 try { return JSON.parse(localStorage.getItem("waterlily-found-easter-eggs") || "[]"); }
 catch(error) { return []; }
}
function isEasterEggFound(id) { return getFoundEasterEggs().includes(id); }
function saveEasterEgg(id) {
 const found = getFoundEasterEggs();
 if (!found.includes(id)) found.push(id);
 try { localStorage.setItem("waterlily-found-easter-eggs",JSON.stringify(found)); } catch(error) {}
 updateEasterEggCounter();
 renderEasterEggDossierSummary();
 attachEasterEggTriggers();
}
function updateEasterEggCounter() {
 const button = document.getElementById("archive-easter-link");
 if (!button) return;
 const found = getFoundEasterEggs().length;
 const count = button.querySelector(".easter-nav-count");
 if (count) count.textContent = found + "/20";
}
function renderEasterEggDossierSummary() {
 const container = document.getElementById("reader-dossier");
 if (!container) return;
 container.querySelector(".dossier-easter-summary")?.remove();
 const found = getFoundEasterEggs().length;
 const section = createElement("section","dossier-section dossier-easter-summary");
 section.append(createElement("span","dossier-section-kicker","06 / HIDDEN ARCHIVE"),createElement("h3","","Коллекция пасхалок"),createElement("p","dossier-note","Скрытые детали, сообщения и небольшие интерактивы, обнаруженные на страницах архива."));
 const count = createElement("div","dossier-easter-count",found+" / 20 найдено");
 const track = createElement("div","dossier-easter-track");
 const fill = createElement("span","dossier-easter-fill");
 fill.style.width=(found/20*100)+"%";
 track.appendChild(fill);
 const open = createElement("button","dossier-easter-open","Открыть коллекцию");
 open.type="button";
 open.addEventListener("click",()=>openEasterModal());
 section.append(count,track,open);
 container.querySelector(".dossier-spread")?.appendChild(section);
}
function attachEasterEggTriggers() {
 const episode = getSelectedEpisode();
 const foundCount = getFoundEasterEggs().length;
 easterEggs.forEach(egg => {
  if (episode < Number(egg.episode)) return;
  if (egg.id === "archive-keeper" && foundCount < 19) return;
  let targets = [];
  if (egg.targetSelector) {
   targets = Array.from(document.querySelectorAll(egg.targetSelector));
   if (egg.targetText) targets = targets.filter(el => (el.textContent||"").includes(egg.targetText));
  } else {
   const panel = document.getElementById(egg.panel);
   if (panel) targets = Array.from(panel.querySelectorAll("article")).filter(el => {
    const heading=el.querySelector("h3");
    return heading && heading.textContent.includes(egg.targetText || "");
   });
  }
  targets.forEach(target => {
   const existingTrigger=target.querySelector('[data-easter-trigger="'+egg.id+'"]');
   if (existingTrigger) {
    existingTrigger.textContent=isEasterEggFound(egg.id)?"✦":"✧";
    existingTrigger.title=isEasterEggFound(egg.id)?"Найдено: "+egg.title:"Здесь спрятана деталь";
    return;
   }
   const trigger = createElement("button","easter-trigger",isEasterEggFound(egg.id)?"✦":"✧");
   trigger.type="button";
   trigger.dataset.easterTrigger=egg.id;
   trigger.setAttribute("aria-label",(isEasterEggFound(egg.id)?"Открыть найденную пасхалку: ":"Обнаружить пасхалку: ")+egg.title);
   trigger.title=isEasterEggFound(egg.id)?"Найдено: "+egg.title:"Здесь спрятана деталь";
   trigger.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();openEasterModal(egg.id,true);});
   target.appendChild(trigger);
   target.classList.add("has-easter-trigger");
  });
 });
 updateEasterEggCounter();
}
function openEasterModal(selectedId,fromTrigger=false) {
 const overlay=createElement("div","easter-overlay");
 overlay.setAttribute("role","presentation");
 let activeId=selectedId||null;
 let pendingReply="";
 const dialog=createElement("section","easter-dialog");
 dialog.setAttribute("role","dialog");
 dialog.setAttribute("aria-modal","true");
 dialog.setAttribute("aria-labelledby","easter-dialog-title");
 function close(){overlay.remove();}
 function renderView() {
  dialog.innerHTML="";
  const found=getFoundEasterEggs();
  const header=createElement("header","easter-header");
  const heading=createElement("div","easter-heading");
  heading.append(createElement("span","easter-kicker","WATER LILY · HIDDEN ARCHIVE"),createElement("h2","","Архив пасхалок"),createElement("p","","Небольшие находки, спрятанные среди материалов расследования."));
  const closeButton=createElement("button","easter-close","×");
  closeButton.type="button";closeButton.setAttribute("aria-label","Закрыть коллекцию");closeButton.addEventListener("click",close);
  header.append(heading,closeButton);dialog.appendChild(header);
  const progress=createElement("div","easter-progress");
  progress.append(createElement("strong","",found.length+" / 20"),createElement("span","","найдено"));
  const track=createElement("div","easter-progress-track");const fill=createElement("span","easter-progress-fill");fill.style.width=(found.length/20*100)+"%";track.appendChild(fill);progress.appendChild(track);dialog.appendChild(progress);
  if(activeId) {
   const egg=easterEggs.find(item=>item.id===activeId);
   if(egg) {
    const back=createElement("button","easter-back","← К коллекции");back.type="button";back.addEventListener("click",()=>{activeId=null;pendingReply="";renderView();});dialog.appendChild(back);
    const body=createElement("div","easter-detail");
    body.append(createElement("span","easter-kind",egg.kind+" · СЕРИЯ "+String(egg.episode).padStart(2,"0")),createElement("h3","",egg.title),createElement("p","",egg.intro));
    if(isEasterEggFound(egg.id)) {
     body.append(createElement("div","easter-reward", "✦ "+egg.reward),createElement("span","easter-found-label","НАХОДКА СОХРАНЕНА В ЛИЧНОМ ДЕЛЕ"));
    } else if(fromTrigger) {
     const choices=createElement("div","easter-options");
     (egg.options||[]).forEach(option=>{
      const choice=createElement("button","easter-option",option.label);choice.type="button";
      choice.addEventListener("click",()=>{
       pendingReply=option.reply||"Находка добавлена в архив.";
       choices.innerHTML="";
       choices.appendChild(createElement("p","easter-reply",pendingReply));
       const save=createElement("button","easter-save","Сохранить находку");save.type="button";
       save.addEventListener("click",()=>{saveEasterEgg(egg.id);renderView();});
       choices.appendChild(save);
      });
      choices.appendChild(choice);
     });
     body.appendChild(choices);
    } else {
     body.append(createElement("p","easter-hint","Подсказка: "+egg.hint),createElement("p","easter-locked-note","Найди маленькую отметку на соответствующей странице, чтобы открыть эту находку."));
    }
    dialog.appendChild(body);
   }
  } else {
   const list=createElement("div","easter-list");
   easterEggs.forEach((egg,index)=>{
    const unlocked=getSelectedEpisode()>=Number(egg.episode);
    const isFound=found.includes(egg.id);
    const item=createElement("button","easter-list-item"+(isFound?" found":"")+(unlocked?"":" locked"));
    item.type="button";item.disabled=!unlocked;
    item.append(createElement("span","easter-list-number",String(index+1).padStart(2,"0")),createElement("span","easter-list-copy",egg.title),createElement("span","easter-list-status",!unlocked?"ЗАКРЫТО":isFound?"НАЙДЕНО":"НЕ НАЙДЕНО"));
    item.addEventListener("click",()=>{activeId=egg.id;fromTrigger=false;renderView();});
    list.appendChild(item);
   });
   dialog.appendChild(list);
   dialog.appendChild(createElement("p","easter-footnote","Закрытые находки откроются по мере прохождения серий. Подсказки не раскрывают точное место поиска."));
  }
 }
 overlay.appendChild(dialog);
 overlay.addEventListener("click",event=>{if(event.target===overlay)close();});
 document.body.appendChild(overlay);
 renderView();
 const closeOnEscape=event=>{if(event.key==="Escape"){close();document.removeEventListener("keydown",closeOnEscape);}};
 document.addEventListener("keydown",closeOnEscape);
}
function showEasterWelcome() {
 if (localStorage.getItem("waterlily-easter-welcome")) return;
 localStorage.setItem("waterlily-easter-welcome","1");
 const overlay=createElement("div","easter-overlay");
 const dialog=createElement("section","easter-dialog easter-welcome");
 dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");
 dialog.append(createElement("span","easter-kicker","WATER LILY · PRIVATE ARCHIVE"),createElement("h2","","В архиве есть скрытые отметки"),createElement("p","","Некоторые детали можно обнаружить самостоятельно. Обращай внимание на маленькие символы ✧ рядом с материалами, персонажами и локациями. Найденное сохранится в коллекции пасхалок и в личном досье."));
 const button=createElement("button","easter-save","Понятно");button.type="button";button.addEventListener("click",()=>overlay.remove());dialog.appendChild(button);overlay.appendChild(dialog);document.body.appendChild(overlay);
}

// Первоначальная отрисовка
render();
renderClues();
renderClueMap();
renderTimeline();
renderStory();
renderTheories();
renderDiscussionTopics();
renderDossier();
renderReaderQuestions();
renderDocuments();
renderLocationMap();
attachEasterEggTriggers();
updateEasterEggCounter();
// Поиск персонажей
const searchInput = document.getElementById("search");
if (searchInput) {searchInput.addEventListener("input", event => {render(event.target.value);attachEasterEggTriggers();});}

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
    <linearGradient id="bay-water" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6e9a9b"/><stop offset=".55" stop-color="#9bb9b0"/><stop offset="1" stop-color="#557f82"/></linearGradient>
    <linearGradient id="bay-land" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#d9d0ad"/><stop offset=".48" stop-color="#c5c6a0"/><stop offset="1" stop-color="#9daa83"/></linearGradient>
    <linearGradient id="roof" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7e7770"/><stop offset="1" stop-color="#414d4a"/></linearGradient>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f0dfc0"/><stop offset="1" stop-color="#b99d7c"/></linearGradient>
    <pattern id="waves" width="70" height="34" patternUnits="userSpaceOnUse"><path d="M4 13q12-8 24 0t24 0" fill="none" stroke="#e9e3ca" stroke-width="2" opacity=".45"/></pattern>
    <pattern id="paper" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#796d50" opacity=".12"/></pattern>
    <g id="bay-house"><rect x="-18" y="-13" width="36" height="26" rx="2" fill="url(#wall)" stroke="#75634e" stroke-width="2"/><path d="M-22-12L0-28 22-12Z" fill="url(#roof)" stroke="#4b514c" stroke-width="2"/><path d="M-10-5h7v9h-7zM4-5h7v9H4z" fill="#78918c" stroke="#eee0c2" stroke-width="1.5"/><path d="M-3 13V3h6v10" fill="#6b5544"/></g>
    <g id="bay-tree"><circle r="13" fill="#71896b" stroke="#506b58" stroke-width="2"/><circle cx="-5" cy="-5" r="6" fill="#a4ad7e" opacity=".8"/><path d="M0 10v12" stroke="#725f47" stroke-width="3"/></g>
    <g id="bay-pine"><path d="M0-24L-16 5H-7L-20 18H20L7 5H16Z" fill="#526f5c" stroke="#3d5a4d" stroke-width="2"/><path d="M0 16v13" stroke="#715e45" stroke-width="4"/></g>
   </defs>
   <rect width="1000" height="650" fill="url(#bay-land)"/><rect width="1000" height="650" fill="url(#paper)"/>
   <path d="M0 0H250Q230 80 275 130T250 260Q310 330 260 405T285 530Q245 600 275 650H0Z" fill="url(#bay-water)"/>
   <path d="M0 0H250Q230 80 275 130T250 260Q310 330 260 405T285 530Q245 600 275 650H0Z" fill="url(#waves)"/>
   <path d="M246 0Q225 80 270 130T245 260Q305 330 255 405T280 530Q240 600 270 650" fill="none" stroke="#f1e5c7" stroke-width="13" opacity=".7"/>
   <path d="M250 0Q230 80 275 130T250 260Q310 330 260 405T285 530Q245 600 275 650" fill="none" stroke="#788c77" stroke-width="3"/>
   <path d="M300 75Q440 5 580 55T900 90M300 95Q445 28 580 78T930 112M315 570Q455 520 580 570T920 585" fill="none" stroke="#8e9674" stroke-width="2" opacity=".45"/>
   <path d="M385-20Q420 85 390 160T490 275Q590 340 560 440T700 670" fill="none" stroke="#a98c65" stroke-width="25" opacity=".75"/><path d="M385-20Q420 85 390 160T490 275Q590 340 560 440T700 670" fill="none" stroke="#f2e5c8" stroke-width="4" stroke-dasharray="12 10"/>
   <path d="M280 215Q430 190 550 240T900 250M300 490Q460 430 650 475T940 520" fill="none" stroke="#b18f67" stroke-width="15" opacity=".7"/><path d="M280 215Q430 190 550 240T900 250M300 490Q460 430 650 475T940 520" fill="none" stroke="#f0e2c5" stroke-width="3" stroke-dasharray="9 9"/>
   <path d="M0 500Q80 455 150 490T270 470" fill="none" stroke="#e8d7b4" stroke-width="8" opacity=".6"/>
   <g opacity=".95">
    <use href="#bay-house" x="345" y="185"/><use href="#bay-house" x="405" y="205"/><use href="#bay-house" x="465" y="180"/><use href="#bay-house" x="530" y="205"/><use href="#bay-house" x="600" y="190"/><use href="#bay-house" x="660" y="220"/><use href="#bay-house" x="720" y="200"/><use href="#bay-house" x="780" y="230"/>
    <use href="#bay-house" x="350" y="285"/><use href="#bay-house" x="415" y="300"/><use href="#bay-house" x="485" y="290"/><use href="#bay-house" x="550" y="315"/><use href="#bay-house" x="625" y="295"/><use href="#bay-house" x="695" y="320"/><use href="#bay-house" x="760" y="300"/>
    <use href="#bay-house" x="390" y="390"/><use href="#bay-house" x="455" y="405"/><use href="#bay-house" x="525" y="390"/><use href="#bay-house" x="600" y="410"/><use href="#bay-house" x="675" y="390"/><use href="#bay-house" x="745" y="415"/>
   </g>
   <g>
    <use href="#bay-tree" x="315" y="105"/><use href="#bay-tree" x="350" y="90"/><use href="#bay-tree" x="385" y="105"/><use href="#bay-tree" x="815" y="130"/><use href="#bay-tree" x="850" y="145"/><use href="#bay-tree" x="890" y="120"/><use href="#bay-tree" x="310" y="545"/><use href="#bay-tree" x="350" y="570"/><use href="#bay-tree" x="390" y="550"/><use href="#bay-pine" x="915" y="370"/><use href="#bay-pine" x="880" y="400"/><use href="#bay-pine" x="930" y="430"/><use href="#bay-pine" x="320" y="440"/>
   </g>
   <g class="bay-church"><path d="M485 245h70v75h-70z" fill="#e7d9bb" stroke="#665a4c" stroke-width="3"/><path d="M475 248l45-40 45 40z" fill="#5b6561" stroke="#46524d" stroke-width="3"/><path d="M510 208v-48l10-20 10 20v48" fill="#e5d7b7" stroke="#665a4c" stroke-width="3"/><path d="M515 275h10v45h-10zM495 260h12v18h-12zM535 260h12v18h-12z" fill="#78928b" stroke="#f0e1c4" stroke-width="2"/></g>
   <g class="bay-cemetery" fill="none" stroke="#887d68" stroke-width="3"><path d="M790 115v70M775 135h30M825 130v62M812 149h26M855 115v67M842 136h26M885 138v55M873 155h24"/><path d="M760 190h145" stroke="#a99a78" stroke-width="5"/></g>
   <g class="bay-resort"><rect x="790" y="35" width="150" height="48" rx="4" fill="#d9c9a8" stroke="#766b58" stroke-width="3"/><path d="M780 35l85-30 85 30z" fill="#59645f" stroke="#45534e" stroke-width="3"/><rect x="805" y="45" width="120" height="28" fill="#eee0c4" stroke="#8c7c63" stroke-width="2"/><g fill="#78918b" stroke="#f3e5c9" stroke-width="2"><rect x="814" y="49" width="13" height="18"/><rect x="839" y="49" width="13" height="18"/><rect x="864" y="49" width="13" height="18"/><rect x="889" y="49" width="13" height="18"/></g><path d="M855 35V20h20v15" fill="#c7b18d" stroke="#766b58" stroke-width="2"/></g>
   <g class="bay-garage"><rect x="770" y="340" width="105" height="55" fill="#b9a17f" stroke="#75634d" stroke-width="3"/><path d="M760 340l60-30 65 30z" fill="#59615c" stroke="#4b554f" stroke-width="3"/><rect x="790" y="355" width="30" height="40" fill="#7b8176" stroke="#5d5c4d" stroke-width="2"/><rect x="832" y="354" width="28" height="18" fill="#829a93"/></g>
   <g class="bay-port"><path d="M400 535l180 30 55-18 20 18-58 28-200-30z" fill="#9b7d5d" stroke="#6b5b48" stroke-width="3"/><path d="M470 542v-75M540 552v-80M610 559v-60" stroke="#876d50" stroke-width="9"/><path d="M470 467l30 25h-30zM540 472l28 22h-28z" fill="#f2e5c8" stroke="#8c7b61" stroke-width="2"/></g>
   <g class="bay-beach"><path d="M0 570Q70 530 135 560T270 570L270 650H0Z" fill="#e6d3a9" opacity=".9"/><path d="M5 590q55-22 105 0t105 0" fill="none" stroke="#f5ebd2" stroke-width="5"/></g>
   <g class="bay-estate"><rect x="640" y="105" width="120" height="54" rx="3" fill="#d8c6a3" stroke="#6d604d" stroke-width="3"/><path d="M628 106l72-35 72 35z" fill="#515d59" stroke="#46524e" stroke-width="3"/><g fill="#78928b" stroke="#f2e2c5" stroke-width="2"><rect x="655" y="118" width="17" height="25"/><rect x="692" y="118" width="17" height="25"/><rect x="729" y="118" width="17" height="25"/></g></g>

  `;
 } else {
  svg.innerHTML = `
   <defs>
    <linearGradient id="estate-lawn" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d6d5aa"/><stop offset=".5" stop-color="#b7c398"/><stop offset="1" stop-color="#8fa17d"/></linearGradient>
    <linearGradient id="estate-stone" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e8d7b8"/><stop offset="1" stop-color="#b69a79"/></linearGradient>
    <linearGradient id="estate-roof" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6c7772"/><stop offset="1" stop-color="#394943"/></linearGradient>
    <pattern id="estate-grass" width="35" height="35" patternUnits="userSpaceOnUse"><path d="M3 30l5-8m8 10l4-7m8 6l3-6" stroke="#718568" stroke-width="1" opacity=".35"/></pattern>
    <g id="estate-tree"><circle r="22" fill="#6f8969" stroke="#4f6b55" stroke-width="3"/><circle cx="-7" cy="-7" r="9" fill="#a6b084" opacity=".75"/><circle cx="8" cy="5" r="7" fill="#879b70"/><path d="M0 18v12" stroke="#725e45" stroke-width="4"/></g>
    <g id="estate-window"><rect width="19" height="29" rx="8" fill="#718d88" stroke="#f1e0c2" stroke-width="3"/><path d="M9.5 0v29M0 14h19" stroke="#e9d8b8" stroke-width="2"/></g>
   </defs>
   <rect width="1000" height="650" fill="url(#estate-lawn)"/><rect width="1000" height="650" fill="url(#estate-grass)"/>
   <path d="M0 0H1000V650H0Z" fill="none" stroke="#8d7b58" stroke-width="12" opacity=".55"/>
   <path d="M60 75Q230 20 450 75T930 80L950 570Q720 625 500 570T70 575Z" fill="#9aab84" opacity=".35" stroke="#6f8569" stroke-width="4" stroke-dasharray="10 9"/>
   <path d="M500 390C420 300 290 280 180 360S170 500 300 535 510 480 530 410M520 385C650 285 790 300 860 380S830 500 700 540" fill="none" stroke="#b99a70" stroke-width="25" opacity=".85"/><path d="M500 390C420 300 290 280 180 360S170 500 300 535 510 480 530 410M520 385C650 285 790 300 860 380S830 500 700 540" fill="none" stroke="#f0e3c7" stroke-width="4" stroke-dasharray="12 10"/>
   <path d="M510 370V100M540 400V575M470 385H110M575 385H900" stroke="#d7c49c" stroke-width="12" opacity=".65"/>
   <g opacity=".95"><use href="#estate-tree" x="110" y="130"/><use href="#estate-tree" x="165" y="105"/><use href="#estate-tree" x="220" y="130"/><use href="#estate-tree" x="800" y="120"/><use href="#estate-tree" x="860" y="150"/><use href="#estate-tree" x="900" y="205"/><use href="#estate-tree" x="120" y="490"/><use href="#estate-tree" x="175" y="535"/><use href="#estate-tree" x="840" y="525"/><use href="#estate-tree" x="900" y="485"/><use href="#estate-tree" x="735" y="85"/></g>
   <g class="estate-main-house">
    <rect x="315" y="220" width="370" height="190" rx="4" fill="url(#estate-stone)" stroke="#6e5d49" stroke-width="6"/>
    <rect x="350" y="250" width="300" height="140" fill="#d9c6a4" stroke="#8c7557" stroke-width="3"/>
    <path d="M295 225L375 150 455 225ZM430 225L500 130 575 225ZM555 225L635 155 710 225Z" fill="url(#estate-roof)" stroke="#3f514a" stroke-width="5"/>
    <path d="M365 158l10-25 10 25M490 140l10-32 10 32M625 165l10-26 10 26" fill="#8d8a78" stroke="#6c5a48" stroke-width="4"/>
    <path d="M480 390V325Q500 295 520 325V390Z" fill="#705b47" stroke="#e9d8b8" stroke-width="4"/>
    <g><use href="#estate-window" x="365" y="270"/><use href="#estate-window" x="410" y="270"/><use href="#estate-window" x="555" y="270"/><use href="#estate-window" x="600" y="270"/><use href="#estate-window" x="365" y="330"/><use href="#estate-window" x="420" y="330"/><use href="#estate-window" x="550" y="330"/><use href="#estate-window" x="605" y="330"/></g>
    <path d="M450 410H550L570 430H430Z" fill="#a78b69" stroke="#745f49" stroke-width="3"/>
    <path d="M390 220v-28h28v28M585 220v-28h28v28" fill="#7a8178" stroke="#4d5c53" stroke-width="3"/>
   </g>
   <g class="estate-terrace"><path d="M345 420H655L700 465H300Z" fill="#c7b28d" stroke="#8d7758" stroke-width="4"/><path d="M330 430H670M350 447H650" stroke="#8b7557" stroke-width="3"/><path d="M365 420v30M635 420v30" stroke="#f0e2c4" stroke-width="5"/></g>
   <g class="estate-pool"><rect x="735" y="365" width="155" height="82" rx="14" fill="#d6c6a5" stroke="#79694e" stroke-width="6"/><rect x="748" y="377" width="129" height="58" rx="10" fill="#6fa3a0" stroke="#e6ddc4" stroke-width="4"/><path d="M760 395q20-10 40 0t40 0t25 0" fill="none" stroke="#d9eee0" stroke-width="3" opacity=".8"/></g>
   <g class="estate-guest-house"><rect x="105" y="345" width="125" height="92" fill="url(#estate-stone)" stroke="#6e5d49" stroke-width="4"/><path d="M92 347l75-55 76 55z" fill="url(#estate-roof)" stroke="#43534d" stroke-width="4"/><use href="#estate-window" x="125" y="365"/><use href="#estate-window" x="185" y="365"/></g>
   <g class="estate-library"><rect x="730" y="125" width="145" height="100" fill="#d6c3a2" stroke="#71604b" stroke-width="4"/><path d="M715 128l88-50 88 50z" fill="url(#estate-roof)" stroke="#43534d" stroke-width="4"/><use href="#estate-window" x="750" y="155"/><use href="#estate-window" x="795" y="155"/><use href="#estate-window" x="840" y="155"/></g>
   <g class="estate-gardens"><path d="M270 100H420V160H270ZM580 480H730V545H580ZM260 480H390V540H260Z" fill="#8b9b70" stroke="#687d5c" stroke-width="5"/><path d="M280 115H410V145H280ZM595 495H715V530H595ZM275 495H375V525H275Z" fill="#d5b99b" stroke="#9c7d68" stroke-width="2"/><g fill="#c88f91"><circle cx="292" cy="130" r="5"/><circle cx="320" cy="130" r="5"/><circle cx="348" cy="130" r="5"/><circle cx="610" cy="510" r="5"/><circle cx="640" cy="510" r="5"/><circle cx="670" cy="510" r="5"/></g></g>
   <g class="estate-flowers" fill="#c88e91" stroke="#f0d7bc" stroke-width="2"><circle cx="290" cy="210" r="8"/><circle cx="270" cy="225" r="7"/><circle cx="710" cy="250" r="8"/><circle cx="730" cy="265" r="7"/><circle cx="300" cy="455" r="8"/><circle cx="700" cy="465" r="8"/><circle cx="770" cy="340" r="7"/></g>

  `;
 }
 const annotation = activeLocationMap === "manor"
  ? '<g class="map-hand-note" aria-hidden="true"><text x="42" y="58" class="map-hand-title">Поместье Фэйрчайлдов</text><text x="44" y="82" class="map-hand-subtitle">план территории · архив наблюдений</text><path d="M44 91q95 7 205-1" class="map-hand-underline"/></g>'
  : '<g class="map-hand-note" aria-hidden="true"><text x="38" y="58" class="map-hand-title">Уиндроуз-Бей</text><text x="40" y="82" class="map-hand-subtitle">побережье · заметки к делу</text><path d="M40 91q78 7 170-1" class="map-hand-underline"/></g>';
 svg.insertAdjacentHTML("beforeend",annotation);
 surface.appendChild(svg);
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
 attachEasterEggTriggers();
}
document.querySelectorAll("[data-map-view]").forEach(button => {
 button.addEventListener("click",() => {
  activeLocationMap = button.dataset.mapView;
  selectedLocationId = null;
  renderLocationMap();
  attachEasterEggTriggers();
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
 const page = document.getElementById(panelId);
 if (!page || !page.classList.contains("panel")) return;
 document.querySelectorAll(".main-nav button").forEach(item => item.classList.remove("active"));
 document.querySelectorAll(".panel").forEach(panel => panel.classList.remove("active"));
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
document.querySelectorAll(".home-card[data-tab]").forEach(button => {
 button.addEventListener("click", () => showPanel(button.dataset.tab));
});

// Плитки рабочего стола расследования
document.querySelectorAll(".dashboard-tile[data-tab]").forEach(button => {
 button.addEventListener("click", () => showPanel(button.dataset.tab));
});
// Кнопка личного досье в верхней строке архива
document.querySelector(".archive-dossier-link")?.addEventListener("click", () => showPanel("dossier"));
document.getElementById("archive-easter-link")?.addEventListener("click", () => openEasterModal());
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
renderClueMap();
renderStory();
renderTimeline();
renderTheories();
renderDiscussionTopics();
renderDossier();
renderReaderQuestions();
renderEpisodeDescription();
renderDocuments();
renderLocationMap();
attachEasterEggTriggers();
updateEasterEggCounter();
showEasterWelcome();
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





