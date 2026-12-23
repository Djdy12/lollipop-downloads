// Gallery: lists the packs in the Gallery's index.json (format: gallery/README.md in the app's repo).
// Everything from the index is put on the page as text, never as HTML.
;(function () {
  var INDEX = 'https://raw.githubusercontent.com/Djdy12/lollipop-gallery/main/index.json'
  var KINDS = { sounds: 'Sound pack', motion: 'Motion pack', theme: 'Theme' }

  function el(tag, cls, text) {
    var n = document.createElement(tag)
    if (cls) n.className = cls
    if (text !== undefined) n.textContent = text
    return n
  }
  function bytes(n) {
    if (typeof n !== 'number' || !(n >= 0)) return ''
    return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' kB'
  }
  var str = function (v, max) { return typeof v === 'string' ? v.slice(0, max) : '' }

  // Preview images are relative to index.json; only https images from GitHub's raw host are shown (see the CSP).
  function imageUrl(p) {
    try {
      var u = new URL(p, INDEX)
      return u.protocol === 'https:' && u.host === 'raw.githubusercontent.com' ? u.href : null
    } catch (e) {
      return null
    }
  }

  function card(p) {
    var li = el('li', 'card pack')
    var img = p.preview && typeof p.preview.image === 'string' && imageUrl(p.preview.image)
    if (img) {
      var pic = el('img', 'preview-img')
      pic.src = img
      pic.alt = ''
      pic.loading = 'lazy'
      li.appendChild(pic)
    }
    var top = el('div', 'pack-top')
    var kind = el('span', 'chip' + (p.kind === 'theme' ? ' beta' : ''), KINDS[p.kind] || 'Pack')
    top.appendChild(kind)
    if (p.version) top.appendChild(el('span', 'chip', 'v' + str(p.version, 20)))
    li.appendChild(top)
    li.appendChild(el('h3', '', str(p.name, 60)))
    if (p.author) li.appendChild(el('p', 'by', 'by ' + str(p.author, 60)))
    li.appendChild(el('p', 'desc', str(p.description, 280)))
    var sounds = p.preview && Array.isArray(p.preview.sounds) ? p.preview.sounds.filter(function (s) { return typeof s === 'string' }).slice(0, 6) : []
    if (sounds.length) {
      // "Cartoon · Tab open" → "Tab open"
      var names = sounds.map(function (s) { return s.replace(/^.*·\s*/, '') })
      li.appendChild(el('p', 'sounds', 'Preview in Lollipop: ' + names.join(', ')))
    }
    if (Array.isArray(p.tags) && p.tags.length) {
      var tags = el('ul', 'tags')
      tags.setAttribute('aria-label', 'Tags')
      p.tags.slice(0, 8).forEach(function (t) {
        if (typeof t === 'string') tags.appendChild(el('li', '', t.slice(0, 24)))
      })
      li.appendChild(tags)
    }
    var foot = el('div', 'pack-foot')
    var size = bytes(p.bytes)
    if (size) foot.appendChild(el('span', '', size))
    if (p.minLollipop) foot.appendChild(el('span', '', 'needs Lollipop ' + str(p.minLollipop, 20) + '+'))
    if (p.kind === 'theme') foot.appendChild(el('span', '', 'not installable yet'))
    li.appendChild(foot)
    return li
  }

  function status(lines) {
    var box = el('div', 'status')
    lines.forEach(function (l) { box.appendChild(l) })
    return box
  }

  function fail(reason) {
    var target = document.getElementById('packs')
    target.textContent = ''
    var strong = el('p')
    strong.appendChild(el('strong', '', 'The Gallery’s pack list isn’t reachable right now.'))
    var p2 = el('p', '', reason + ' Lollipop’s own Gallery keeps the last list it saw, so try ')
    p2.appendChild(el('code', '', 'lollipop://gallery'))
    p2.appendChild(document.createTextNode(' in Lollipop.'))
    target.appendChild(status([strong, p2]))
  }

  document.addEventListener('DOMContentLoaded', function () {
    fetch(INDEX, { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status === 404 ? 'The Gallery hasn’t been published yet.' : 'GitHub answered ' + r.status + '.')
        return r.json()
      })
      .then(function (index) {
        if (!index || typeof index !== 'object' || !Array.isArray(index.packs)) throw new Error('The index isn’t in a format this page knows.')
        if (index.lollipopGallery !== 1) throw new Error('The Gallery uses a newer format than this page knows.')
        var packs = index.packs.filter(function (p) { return p && typeof p.id === 'string' && typeof p.name === 'string' })
        var target = document.getElementById('packs')
        target.textContent = ''
        if (!packs.length) {
          target.appendChild(status([el('p', '', 'No packs yet. The first ones are on their way.')]))
          return
        }
        var list = el('ul', 'packs')
        packs.forEach(function (p) { list.appendChild(card(p)) })
        target.appendChild(list)
        var note = document.getElementById('packs-note')
        if (note) {
          var updated = new Date(index.updated)
          note.textContent =
            packs.length + (packs.length === 1 ? ' pack' : ' packs') + ', read live from the Gallery’s index, the same list Lollipop shows.' +
            (isNaN(updated) ? '' : ' Updated ' + window.Lollipop.shortDate(index.updated) + '.')
        }
      })
      .catch(function (err) {
        fail(err && err.message && !/fetch|network/i.test(err.message) ? err.message : 'You may be offline, or GitHub didn’t answer.')
      })
  })
})()
