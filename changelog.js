// Changelog: every release from GitHub, with its notes rendered from Markdown.
// Release notes are treated as untrusted text: everything is escaped first, and only
// headings, lists, bold, inline code and http(s) links are turned back into HTML.
;(function () {
  var RELEASES = 'https://github.com/' + window.Lollipop.repo + '/releases'

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  // Inline Markdown on one line of raw text. Returns safe HTML.
  function inline(raw) {
    var codes = []
    // Code spans first, so nothing inside them is formatted.
    var text = raw.replace(/`([^`]+)`/g, function (_, c) {
      codes.push('<code>' + esc(c) + '</code>')
      return '\u0000' + (codes.length - 1) + '\u0000'
    })
    var links = []
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (all, label, url) {
      if (!/^https?:\/\//i.test(url)) return all
      links.push('<a href="' + esc(url) + '">' + format(esc(label)) + '</a>')
      return '\u0001' + (links.length - 1) + '\u0001'
    })
    text = format(esc(text))
    text = text.replace(/\u0001(\d+)\u0001/g, function (_, i) { return links[i] })
    return text.replace(/\u0000(\d+)\u0000/g, function (_, i) {
      return codes[i]
    })
  }
  // Bold on already-escaped text.
  function format(html) {
    return html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>')
  }

  function markdown(body) {
    var src = String(body || '')
      .replace(/\r\n?/g, '\n')
      .replace(/<!--[\s\S]*?-->/g, '')
    var out = []
    var para = []
    var list = null // { tag, items: [] }
    function flushPara() {
      if (para.length) out.push('<p>' + inline(para.join(' ')) + '</p>')
      para = []
    }
    function flushList() {
      if (list) out.push('<' + list.tag + '>' + list.items.map(function (i) { return '<li>' + inline(i) + '</li>' }).join('') + '</' + list.tag + '>')
      list = null
    }
    src.split('\n').forEach(function (line) {
      var m
      if (!line.trim()) {
        flushPara()
        flushList()
      } else if ((m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line))) {
        flushPara()
        flushList()
        // The release title is the page's h2, so the notes' own headings start at h3.
        var level = m[1].length <= 2 ? 3 : 4
        out.push('<h' + level + '>' + inline(m[2]) + '</h' + level + '>')
      } else if ((m = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(line))) {
        flushPara()
        var tag = /\d/.test(m[1]) ? 'ol' : 'ul'
        if (list && list.tag !== tag) flushList()
        if (!list) list = { tag: tag, items: [] }
        list.items.push(m[2])
      } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
        flushPara()
        flushList()
      } else if (list && /^\s+\S/.test(line)) {
        // A wrapped list item.
        list.items[list.items.length - 1] += ' ' + line.trim()
      } else {
        flushList()
        para.push(line.trim())
      }
    })
    flushPara()
    flushList()
    return out.join('\n')
  }

  function render(list) {
    var box = document.getElementById('releases')
    if (!list.length) {
      box.innerHTML = '<div class="status"><p>No releases yet.</p></div>'
      return
    }
    var latestStable = list.filter(function (r) { return !r.prerelease })[0]
    box.innerHTML = list
      .map(function (r) {
        var tag = esc(r.tag_name)
        var url = /^https:\/\/github\.com\//.test(r.html_url) ? esc(r.html_url) : esc(RELEASES)
        var chips = r.prerelease
          ? '<span class="chip beta"><span class="dot"></span>beta</span>'
          : r === latestStable
            ? '<span class="chip"><span class="dot"></span>latest stable</span>'
            : ''
        // Release names carry " (beta)" already for prereleases; the chip says it instead.
        var title = esc(String(r.name || r.tag_name).replace(/\s*\(beta\)\s*$/i, ''))
        return (
          '<article class="release" id="' + tag + '">' +
          '<div class="release-side"><span class="chip">' + tag + '</span>' + chips +
          '<time datetime="' + esc(r.published_at || '') + '">' + esc(window.Lollipop.shortDate(r.published_at)) + '</time></div>' +
          '<div><h2><a href="' + url + '">' + title + '</a></h2>' +
          '<div class="md">' + (markdown(r.body) || '<p>No notes for this release.</p>') + '</div>' +
          '<p class="assets muted"><a href="' + url + '">Downloads on GitHub</a>' + '</p></div>' +
          '</article>'
        )
      })
      .join('')
    if (location.hash) {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)))
      if (target) target.scrollIntoView()
    }
  }

  function fail(err) {
    document.getElementById('releases').innerHTML =
      '<div class="status"><p><strong>Couldn’t load the changelog from GitHub.</strong></p>' +
      '<p>' + (err && /^GitHub answered/.test(err.message) ? esc(err.message) + '. GitHub may be rate-limiting this network; try again in a few minutes.' : 'You may be offline, or GitHub didn’t answer.') + '</p>' +
      '<p><a href="' + RELEASES + '">Read every release on GitHub</a></p></div>'
  }

  // Exposed for tests in the browser console: Lollipop.markdown('**hi**')
  window.Lollipop.markdown = markdown

  document.addEventListener('DOMContentLoaded', function () {
    window.Lollipop.releases().then(render).catch(fail)
  })
})()
