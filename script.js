const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]

function load(key, fallback) {
  try {
    const value = localStorage.getItem('wlw-' + key)
    return value === null ? fallback : JSON.parse(value)
  } catch {
    return fallback
  }
}

function save(key, value) {
  try {
    localStorage.setItem('wlw-' + key, JSON.stringify(value))
  } catch {}
}

function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
    }[c]))
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII']

let episode = load('prog', 23)
const seen = new Set(load('seen', []))
const myWishes = load('wishes', [])

const home = $('#home')
const page = $('#page')


// главная: рассадка

$('#tables').innerHTML = seating.map((table, t) => `
  <div class="table">
    <h3>${esc(table.table)}</h3>
    <div class="cards">
      ${table.guests.map((g, i) => `
        <button class="place-card${g.empty ? ' empty' : ''}" type="button" data-s="seat-${t}-${i}" data-ep="${g.from}" aria-expanded="false">
          <span class="name">${esc(g.name)}</span>
          <span class="role">${esc(g.role)}</span>
        </button>`).join('')}
      <div class="card-note reveal"><div><div class="note"></div></div></div>
    </div>
  </div>`).join('')

function openSeat(card) {
  const [, t, i] = card.dataset.s.split('-')
  const guest = seating[t].guests[i]
  const table = card.closest('.table')
  const box = table.querySelector('.card-note')
  const wasOpen = card.getAttribute('aria-expanded') === 'true'

  table.querySelectorAll('.place-card').forEach((c) => c.setAttribute('aria-expanded', 'false'))
  if (wasOpen) {
    box.classList.remove('open')
    return
  }
  card.setAttribute('aria-expanded', 'true')
  box.querySelector('.note').innerHTML = `
    <span class="tag${guest.theory ? ' theory' : ''}">${guest.theory ? 'версия' : 'серия ' + guest.from}</span>
    <b>${esc(guest.name)}</b>${esc(guest.secret)}`
  box.classList.add('open')
}


// главная: спойлеры и то, что замечено

function visibleOdd() {
  return $$('#home [data-s]').filter((el) => !el.closest('.locked'))
}

function isGhostUnlocked() {
  const found = visibleOdd().filter((el) => seen.has(el.dataset.s)).length
  return found >=6
}

function countSeen() {
  const all = visibleOdd()
  const found = all.filter((el) => seen.has(el.dataset.s)).length
  const c = $('#seenCount')
  c.classList.add('bump') 
  setTimeout(() => c.classList.remove('bump'), 400)
  const rot = all.length ? found / all.length : 0
  document.documentElement.style.setProperty('--rot', rot.toFixed(2))
  $('#seenCount').textContent = all.length && found === all.length ? 'замечено всё. Лили довольна.' : `замечено ${found} из ${all.length}`
  $('#pearl').classList.toggle('on', found > 0)

  const level = rot >= 0.9 ? 'r4' : rot >= 0.5 ? 'r3' : rot >= 0.25 ? 'r2' : ''
  for (const c of ['r2', 'r3', 'r4']) document.body.classList.toggle(c, c === level)

  $('#ghostWish').classList.toggle('on', isGhostUnlocked()) 
  document.body.classList.toggle('full', all.length > 0 && found === all.length)
}

function updateHome() {
  $('#epNum').textContent = episode
  $$('#home [data-ep]').forEach((el) => el.classList.toggle('locked', +el.dataset.ep > episode))
  $$('.place-card').forEach((card) => {
    const [, t, i] = card.dataset.s.split('-')
    card.querySelector('.role').textContent = card.classList.contains('locked') ? 'откроется позже' : seating[t].guests[i].role
  })
  countSeen()
}

home.addEventListener('click', (e) => {
  const el = e.target.closest('[data-s]')
  if (!el || el.closest('.locked')) return

  if (el.classList.contains('place-card')) {
    openSeat(el)
  } else {
    if (el.classList.contains('deleted')) el.classList.toggle('open')
    $(`.reveal[data-for="${el.dataset.s}"]`)?.classList.toggle('open')
  }

  seen.add(el.dataset.s)
  save('seen', [...seen])
  countSeen()
})

function setEpisode(n) {
  episode = Math.min(23, Math.max(1, n))
  save('prog', episode)
  updateHome()
  if (!page.hidden) {
    const y = scrollY
    render()
    scrollTo({ top: y, behavior: "instant" })
  }
}

$('#epMinus').onclick = () => setEpisode(episode - 1)
$('#epPlus').onclick = () => setEpisode(episode + 1)


// гостевая книга

function addWish(text, name) {
  $('#ghostWish').insertAdjacentHTML('beforebegin', `<div class="wish"><p>${esc(text)}</p><span>${esc(name)}</span></div>`)
}

myWishes.forEach(([text, name]) => addWish(text, name))

$('#wishForm').addEventListener('submit', (e) => {
  e.preventDefault()
  const text = $('#wishText').value.trim()
  const name = $('#wishName').value.trim()
  if (!text || !name) return
  myWishes.push([text, name])
  save('wishes', myWishes)
  addWish(text, name)
  e.target.reset()
})


// разделы

const GROUPS = [
  ['Семья', 'хозяева сезона', 'gold'],
  ['Старые друзья', 'те, кто был рядом пять лет назад', 'silver'],
  ['Гости семьи', 'почётные приглашённые', 'wood'],
  ['Нет в списке', 'но в этой истории они тоже есть', 'snap']
]

const TYPES = { 'настоящее': 'вечер', 'флешбек': 'пять лет назад', 'выбор': 'выбор', 'улика': 'находка', 'персонажи': 'гости' }

guests.forEach((g) => {
  g.re = g.find ? new RegExp(g.find, 'i') : null
  g.img = g.noPhoto ? '' : `img/${g.id}.png`
})

const mentioned = (text) => guests.filter((g) => g.re && g.re.test(text))

function cover(img, kicker, title, text = '') {
  return `
    <header class="cover">
      <img class="photo" src="img/${img}" alt="">
      <div class="col">
        <span class="kicker">${kicker}</span>
        <h1>${title}</h1>
        ${text ? `<p>${text}</p>` : ''}
      </div>
    </header>`
}

function body(html, back = '#/', label = 'На главную') {
  return `<div class="page-body"><div class="col"><a class="back" href="${back}">${label}</a>${html}</div></div>`
}

const chip = (n) => `<span class="chip">серия ${n}</span>`
const notYet = (n) => `<p class="quiet">Откроется, когда дойдёшь до ${n} серии.</p>`

function portrait(g, alt = '') {
  const inside = g.img ? `<img src="${g.img}" alt="${alt}" loading="lazy">` : `<span class="initial">${esc(g.name[0])}</span>`
  return `<div class="frame"><div class="mat"><div class="pic">${inside}</div></div></div>`
}

function frameClass(g) {
  return GROUPS[g.group][2] + (g.id === 'lily' ? ' mourning' : '')
}

function giftCard(c) {
  const known = c.from <= episode
  return `
    <div class="gift">
      <span class="chip">${esc(c.type)} · серия ${c.ep}</span>
      <h3>${esc(c.title)}</h3>
      <p>${esc(known ? c.text : c.text.split('. ')[0] + '.')}</p>
      <p class="status">${known ? esc(c.status) : 'Подробности после ' + c.from + ' серии'}</p>
    </div>`
}


function programPage() {
  const items = episodes.map((e) => {
    const locked = e.n > episode
    return `
      <li class="${locked ? 'locked' : ''}${e.n === episode ? ' now' : ''}">
        <a href="#/programma/${e.n}">
          <span class="num">${ROMAN[e.n]}<small>серия ${e.n}</small></span>
          <h3>${locked ? 'Вечер ещё впереди' : '«' + esc(e.title) + '»'}</h3>
          <p>${locked ? 'Откроется после ' + e.n + ' серии' : esc(e.summary)}</p>
        </a>
      </li>`
  }).join('')

  return cover('reception.png', '23 вечера', 'Программа сезона', 'Каждый вечер назван по стихотворению.') +
    body(`<ol class="evenings">${items}</ol>`)
}

function eveningPage(n) {
  const e = episodes.find((x) => x.n === n)
  if (!e) return programPage()
  if (n > episode) return cover('reception.png', 'вечер ' + ROMAN[n], 'Ещё впереди') + body(notYet(n), '#/programma', 'Вся программа')

  const beats = story.filter((s) => s.ep === n && s.from <= episode)
  const people = mentioned([e.summary, ...beats.map((b) => b.title + ' ' + b.text)].join(' ')).filter((g) => g.from <= episode)
  const gifts = clues.filter((c) => c.ep === n)
  const prev = episodes.find((x) => x.n === n - 1)
  const next = episodes.find((x) => x.n === n + 1 && x.n <= episode)
  const poem = e.poem ? `по стихотворению «${esc(e.poem)}»${e.author ? ', ' + esc(e.author) : ''}` : ''

  let html = `<p class="lead">${esc(e.summary)}</p>`

  if (beats.length) {
    html += `<h2 class="subtitle">Как прошёл вечер</h2><ul class="beats">` + beats.map((b) => `
      <li class="${b.type === 'флешбек' ? 'past' : ''}">
        <span class="chip">${TYPES[b.type] || b.type}</span>
        <h4>${esc(b.title)}</h4>
        <p>${esc(b.text)}</p>
      </li>`).join('') + `</ul>`
  }

  if (people.length) {
    html += `<h2 class="subtitle">Кто был</h2><div class="who">` +
      people.map((g) => `<a href="#/gosti/${g.id}">${g.img ? `<img src="${g.img}" alt="">` : ''}${esc(g.name)}</a>`).join('') + `</div>`
  }

  if (gifts.length) {
    html += `<h2 class="subtitle">Подарки вечера</h2>` + gifts.map(giftCard).join('')
  }

  html += `<nav class="prev-next">
    ${prev ? `<a href="#/programma/${prev.n}">← вечер ${ROMAN[prev.n]}<b>«${esc(prev.title)}»</b></a>` : ''}
    ${next ? `<a class="next" href="#/programma/${next.n}">вечер ${ROMAN[next.n]} →<b>«${esc(next.title)}»</b></a>` : ''}
  </nav>`

  return cover(n % 2 ? 'manor-day.png' : 'reception.png', `вечер ${ROMAN[n]} · серия ${n}`, '«' + esc(e.title) + '»', poem) +
    body(html, '#/programma', 'Вся программа')
}


function guestsPage() {
  const groups = GROUPS.map(([title, text], i) => {
    const cards = guests.filter((g) => g.group === i).map((g) => {
      const locked = g.from > episode
      return `
        <a class="guest ${frameClass(g)}${locked ? ' locked' : ''}" href="#/gosti/${g.id}">
          ${portrait(g, locked ? '' : esc(g.name))}
          <span class="name">${locked ? 'Гость прибудет позже' : esc(g.name)}</span>
          <span class="role">${locked ? 'с ' + g.from + ' серии' : esc(g.role)}</span>
        </a>`
    }).join('')
    return `<section class="group"><h2>${title}</h2><p class="quiet">${text}</p><div class="portraits">${cards}</div></section>`
  }).join('')

  return cover('library.png', 'кто приглашён', 'Гости', 'Нажми на гостя, чтобы открыть досье.') + body(groups)
}

function guestPage(id) {
  const g = guests.find((x) => x.id === id)
  if (!g) return guestsPage()
  if (g.from > episode) return cover('library.png', 'досье', 'Гость прибудет позже') + body(notYet(g.from), '#/gosti', 'Все гости')

  const facts = g.facts.filter(([n]) => n <= episode)
  const hidden = g.facts.length - facts.length
  const eps = g.re ? [...new Set(story.filter((s) => s.from <= episode && g.re.test(s.title + ' ' + s.text)).map((s) => s.ep))].sort((a, b) => a - b) : []
  const linked = g.re ? theories.filter((t) => t.from <= episode && g.re.test(t.title + ' ' + t.idea)) : []

  let html = `
    <div class="dossier">
      <div class="${frameClass(g)}">
        ${portrait(g, esc(g.name))}
        ${g.guess ? '<p class="guess">фото подобрано по приметам</p>' : ''}
      </div>
      <div>
        <p class="word">${g.word ? esc(g.word) : 'В списке гостей не значится.'}<small>${g.word ? 'из списка гостей' : 'семья Фэйрчайлд'}</small></p>
        <h2 class="subtitle">Что известно</h2>`

  html += facts.length
    ? `<ul class="facts">${facts.map(([n, text]) => `<li>${chip(n)}<span>${esc(text)}</span></li>`).join('')}</ul>`
    : `<p class="quiet">Пока почти ничего.</p>`

  if (hidden) html += `<p class="quiet" style="margin-top: 12px">Ещё ${hidden} откроется в следующих сериях.</p>`

  if (eps.length) {
    html += `<h2 class="subtitle">Вечера, где появляется</h2><div class="ep-links">` +
      eps.map((n) => `<a href="#/programma/${n}" aria-label="серия ${n}">${n}</a>`).join('') + `</div>`
  }

  if (linked.length) {
    html += `<h2 class="subtitle">Версии гостей</h2><div class="theory-links">` +
      linked.map((t) => `<a href="#/voprosy/v/${t.id}">${esc(t.title)}</a>`).join('') + `</div>`
  }

  html += `</div></div>`

  return cover('library.png', esc(g.role), esc(g.name)) + body(html, '#/gosti', 'Все гости')
}

// отдельная гостевая книга

let bookPage = 0

const bookNotes = [
  {
    text: 'Счастья вам и долгих лет. Уиндроуз-Бэй гордится вами.',
    name: 'Сенатор Сандерс и Джулиан'
  },
  {
    text: 'Пусть в этом доме снова будет музыка.',
    name: 'Семья Романо'
  },
  {
    text: 'Мёртвые умеют ждать.',
    name: 'Л.',
    strange: true
  },
  {
    text: 'Желаем вам долгой и счастливой семейной жизни!',
    name: 'Старые друзья'
  }
]

function guestbookPage() {
const ghostUnlocked = isGhostUnlocked()

const entries = [
  ...bookNotes.filter((item) => !item.strange || ghostUnlocked),
  ...myWishes.map(([text, name]) => ({ text, name }))
]
  const perSpread = 4
  const totalPages = Math.max(1, Math.ceil(entries.length / perSpread))
  bookPage = Math.min(bookPage, totalPages - 1)

  const current = entries.slice(
    bookPage * perSpread,
    bookPage * perSpread + perSpread
  )

  const left = current.slice(0, 2)
  const right = current.slice(2, 4)

  const renderEntries = (list) => list.map((item, i) => `
    <article class="book-entry${item.strange ? ' strange' : ''}">
      <p>${esc(item.text)}</p>
      <span>${esc(item.name)}</span>
      ${item.comment ? `<small class="book-comment">${esc(item.comment)}</small>` : ''}
    </article>
  `).join('')

  return cover(
    'gosti-book.png',
    'память этого дома',
    'Гостевая книга',
    'Оставьте несколько строк — пусть они останутся здесь.'
  ) + body(`
    <div class="guestbook">
      <div class="book-spread">
        <section class="book-page left-page">
          <span class="book-number">${bookPage * 2 + 1}</span>
          ${renderEntries(left)}
        </section>
        <section class="book-page right-page">
          <span class="book-number">${bookPage * 2 + 2}</span>
          ${renderEntries(right)}
        </section>
      </div>

      <div class="book-controls">
        <button type="button" data-book-turn="-1" ${bookPage === 0 ? 'disabled' : ''}>← Назад</button>
        <span>${bookPage + 1} / ${totalPages}</span>
        <button type="button" data-book-turn="1" ${bookPage >= totalPages - 1 ? 'disabled' : ''}>Далее →</button>
      </div>

      <form class="wish-form" id="bookWishForm">
        <h2 class="subtitle">Оставить запись</h2>
        <label class="quiet" for="bookWishText">Ваше пожелание</label>
        <textarea id="bookWishText" maxlength="300" required></textarea>
        <input id="bookWishName" placeholder="Ваше имя" maxlength="40" required>
        <button type="submit">Оставить запись</button>
      </form>
    </div>
  `, '#/', 'На главную')
}

let tab = 'q'

function qa(id, tag, title, inside, theory = false) {
  return `
    <div class="qa" id="${id}">
      <button type="button" aria-expanded="false">
        <span class="chip${theory ? ' theory' : ''}">${esc(tag)}</span>
        <h3>${esc(title)}</h3>
      </button>
      <div class="reveal"><div><div class="answer">${inside}</div></div></div>
    </div>`
}

const bullets = (list, cls) => `<ul class="${cls}">${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`

function questionsPage() {
  let list = ''

  if (tab === 'q') {
    list = questions.filter((q) => q.from <= episode).map((q) =>
      qa('q-' + q.id, q.tag, q.title, `<h4>что известно</h4>${bullets(q.known, 'pro')}<h4>что неясно</h4>${bullets(q.unknown, 'con')}`)
    ).join('') || notYet(9)
  }

  if (tab === 'v') {
    list = theories.filter((t) => t.from <= episode).map((t) =>
      qa('v-' + t.id, t.tag, t.title, `<p>${esc(t.idea)}</p><h4>за</h4>${bullets(t.pro, 'pro')}<h4>против</h4>${bullets(t.con, 'con')}`, true)
    ).join('') || notYet(9)
  }

  if (tab === 't') {
    const events = timeline.filter((t) => t.from <= episode)
    const periods = [...new Set(events.map((t) => t.period))]
    list = periods.map((p) => `
      <h3 class="period">${esc(p)}</h3>
      <ul class="beats">${events.filter((t) => t.period === p).map((t) => `
        <li class="${p === 'Настоящее' ? '' : 'past'}">
          <span class="chip">${esc(t.when)}</span>
          <h4>${esc(t.title)}</h4>
          <p>${esc(t.text)}</p>
        </li>`).join('')}
      </ul>`).join('')
  }

  const tabs = [['q', 'Вопросы'], ['v', 'Версии'], ['t', 'Как всё было']]
    .map(([k, label]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${tab === k}">${label}</button>`).join('')

  return cover('library-question.png', 'гостям часто интересно', 'Вопросы гостей', 'Пометка «версия» значит теорию, а не факт.') +
    body(`<div class="tabs" role="tablist">${tabs}</div><div class="faq">${list}</div>`)
}

function toggleQa(el, open = !el.classList.contains('open')) {
  el.classList.toggle('open', open)
  el.querySelector('.reveal').classList.toggle('open', open)
  el.querySelector('button').setAttribute('aria-expanded', open)
}


function giftsPage() {
  const found = clues.filter((c) => c.ep <= episode).sort((a, b) => a.ep - b.ep)
  return cover('bath.png', 'для молодых', 'Список подарков', 'Всё, что гости нашли в доме. Никто не признаётся, что это подарил.') +
    body(found.length ? found.map(giftCard).join('') : notYet(3))
}

function placesPage() {
  const towns = `
    <div class="two-towns">
      <div class="pastel"><b>Пастельный город</b>Набережная, винные бары, новый спа и поместье на холме. Таким Уиндроуз-Бэй показывает мэр.</div>
      <div class="real"><b>Настоящий город</b>Магазин пластинок, бар под ним, гонки на пирсе. Всё это мэр хочет закрыть.</div>
    </div>`

  const list = places.filter((p) => p.from <= episode).map((p) => `
    <article>
      ${p.img ? `<img class="photo" src="img/${p.img}" alt="" loading="lazy">` : ''}
      <div class="text">${chip(p.from)}<h3>${esc(p.name)}</h3><p>${esc(p.text)}</p></div>
    </article>`).join('')

  return cover('road.png', 'Уиндроуз-Бэй', 'Как добраться', 'Поместье на холме над океаном.') +
    body(towns + `<div class="places">${list}</div>`)
}

function poemsPage() {
  const list = episodes.map((e) => {
    if (e.n > episode) return `<li class="locked"><span class="num">${e.n}</span><a>Откроется позже</a></li>`
    return `
      <li>
        <span class="num">${e.n}</span>
        <a href="#/programma/${e.n}">«${esc(e.title)}»</a>
        <span class="en">${esc(e.poem)}</span>
        <span class="author">${esc(e.author || 'автор не указан')}</span>
      </li>`
  }).join('')

  return cover('room-day.png', 'для гостей', 'Что почитать', 'Каждый вечер сезона назван по стихотворению.') + body(`<ol class="poems">${list}</ol>`)
}

function render() {
  const hash = location.hash
  const [, section, a, b] = hash.split('/')

  $$('.menu a').forEach((link) => {
    const href = link.getAttribute('href')
    link.classList.toggle('current', href === '#/' + (section || '') || (href === '#/' && !hash.startsWith('#/')))
  })

  if (!hash.startsWith('#/') || hash === '#/') {
    const wasInside = !page.hidden
    page.hidden = true
    home.hidden = false
    document.body.classList.remove('inside')
    if (hash === '#/' || wasInside) scrollTo({ top: 0, behavior: "instant" })
    return
  }

  if (section === 'voprosy' && 'qvt'.includes(a || '-')) tab = a

  const pages = {
    programma: () => (a ? eveningPage(+a) : programPage()),
    gostevaya: guestbookPage,
    gosti: () => (a ? guestPage(a) : guestsPage()),
    voprosy: questionsPage,
    podarki: giftsPage,
    mesta: placesPage,
    stihi: poemsPage,
  }

  page.innerHTML = (pages[section] || programPage)()
  const titles = {
  programma: 'Программа сезона',
  gosti: 'Гости',
  voprosy: 'Вопросы гостей',
  podarki: 'Список подарков',
  mesta: 'Как добраться',
  stihi: 'Что почитать'
}

page.style.animation = 'none'
void page.offsetWidth  /* сброс анимации, стандартный приём */
page.style.animation = ''
document.title = (titles[section] ? titles[section] + ' · ' : '') + 'Амелия и Оливер · сезон торжеств'

  home.hidden = true
  page.hidden = false
  document.body.classList.add('inside')
  scrollTo({ top: 0, behavior: "instant" })

  if (section === 'voprosy' && b) {
    const el = document.getElementById(a + '-' + b)
    if (el) {
      toggleQa(el, true)
      setTimeout(() => el.scrollIntoView({ block: 'start' }), 60)
    }
  }
}

page.addEventListener('click', (e) => {
  const turn = e.target.closest('[data-book-turn]')
  if (turn) {
    bookPage += Number(turn.dataset.bookTurn)
    page.innerHTML = guestbookPage()
    return
  }
  const tabBtn = e.target.closest('[data-tab]')
  if (tabBtn) {
    tab = tabBtn.dataset.tab
    const y = scrollY
    page.innerHTML = questionsPage()
    scrollTo({ top: y, behavior: "instant" })
    return
  }
  const q = e.target.closest('.qa > button')
  if (q) toggleQa(q.parentElement)
})

page.addEventListener('submit', (e) => {
  if (e.target.id !== 'bookWishForm') return

  e.preventDefault()

  const text = $('#bookWishText').value.trim()
  const name = $('#bookWishName').value.trim()

  if (!text || !name) return

  myWishes.push([text, name])
  save('wishes', myWishes)

  bookPage = Math.floor((bookNotes.length + myWishes.length - 1) / 4)
  page.innerHTML = guestbookPage()
})

window.addEventListener('hashchange', render)


// меню

const menu = $('#menu')
const menuBtn = $('#menuBtn')

function toggleMenu(open) {
  menu.classList.toggle('open', open)
  menuBtn.setAttribute('aria-expanded', open)
  document.documentElement.style.overflow = open ? 'hidden' : ''
  if (open) $('#menuClose').focus()
}

menuBtn.onclick = () => toggleMenu(true)
$('#menuClose').onclick = () => toggleMenu(false)
menu.addEventListener('click', (e) => e.target.closest('a') && toggleMenu(false))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return toggleMenu(false)
  if (menu.classList.contains('open')) return
  if (e.key === 'ArrowLeft') setEpisode(episode - 1)
  if (e.key === 'ArrowRight') setEpisode(episode + 1)
})

updateHome()
render()

 const intro = document.getElementById('intro')

if (intro) {
  if (localStorage.getItem('kentervile-intro-v2')) {
    intro.remove()
  } else {
    document.body.style.overflow = 'hidden'

    const introLetter = intro.querySelector('.intro-letter')
    const introMessageContent = document.getElementById('intro-message-content')
    const continueButton = document.getElementById('intro-continue')

    // Заполняем приглашение данными из data.js
    if (introMessageContent && typeof weddingInvitation !== 'undefined') {
      const heading = document.createElement('h2')
      heading.textContent = weddingInvitation.greeting
      introMessageContent.appendChild(heading)
      weddingInvitation.paragraphs.forEach((text) => {
        const paragraph = document.createElement('p')
        paragraph.textContent = text
        introMessageContent.appendChild(paragraph)
      })

      const closing = document.createElement('p')
      closing.className = 'invitation-closing'
      closing.textContent = weddingInvitation.closing
      introMessageContent.appendChild(closing)

      const signature = document.createElement('p')
      signature.className = 'invitation-signature'
      signature.textContent = weddingInvitation.signature
      introMessageContent.appendChild(signature)
    }

    // Открываем конверт
    const openIntro = () => {
      if (intro.classList.contains('open')) return

      intro.classList.add('open')

      setTimeout(() => {
        intro.classList.add('show-message')
      }, 1350)
    }

    // Переход на сайт после прочтения письма
    const closeIntro = () => {
      localStorage.setItem('kentervile-intro-v2', '1')
      document.body.style.overflow = ''
      intro.remove()
    }

    introLetter.addEventListener('click', openIntro)

    introLetter.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        openIntro()
      }
    })

    continueButton.addEventListener('click', closeIntro)
  }
}
