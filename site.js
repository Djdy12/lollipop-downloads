// Shared by every page: light/dark, the current version chips, and copy buttons.
// Loaded in <head> without defer so the saved theme applies before the first paint.
;(function () {
  var root = document.documentElement
  var KEY = 'lollipop-theme'
  try {
    var saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') root.setAttribute('data-theme', saved)
  } catch (e) {}

  function effectiveTheme() {
    var set = root.getAttribute('data-theme')
    if (set) return set
    return window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  }

  var REPO = 'Djdy12/lollipop-downloads'
  var CACHE = 'lollipop-releases'

  // One request per visit, shared by the version chips and the changelog.
  // Resolves to the releases array (newest first), or rejects.
  function releases() {
    try {
      var hit = JSON.parse(sessionStorage.getItem(CACHE) || 'null')
      if (hit && Date.now() - hit.at < 10 * 60 * 1000) return Promise.resolve(hit.data)
    } catch (e) {}
    return fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=30', {
      headers: { Accept: 'application/vnd.github+json' }
    }).then(function (r) {
      if (!r.ok) throw new Error('GitHub answered ' + r.status)
      return r.json().then(function (data) {
        if (!Array.isArray(data)) throw new Error('Unexpected answer from GitHub')
        data = data.filter(function (r) { return !r.draft })
        try {
          sessionStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data: data }))
        } catch (e) {}
        return data
      })
    })
  }

  function shortDate(iso) {
    var d = new Date(iso)
    if (isNaN(d)) return ''
    return d.toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  window.Lollipop = { releases: releases, shortDate: shortDate, repo: REPO }

  document.addEventListener('DOMContentLoaded', function () {
    var toggle = document.querySelector('.theme-toggle')
    if (toggle) {
      var label = function () {
        toggle.setAttribute('aria-label', effectiveTheme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')
      }
      label()
      toggle.addEventListener('click', function () {
        var next = effectiveTheme() === 'dark' ? 'light' : 'dark'
        root.setAttribute('data-theme', next)
        try {
          localStorage.setItem(KEY, next)
        } catch (e) {}
        label()
      })
    }

    // Copy buttons: <button class="copy-btn" data-copy="text">
    Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
      btn.addEventListener('click', function () {
        if (!navigator.clipboard) return
        navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(function () {
          var was = btn.textContent
          btn.textContent = 'Copied'
          setTimeout(function () { btn.textContent = was }, 1400)
        })
      })
    })

    // Version chips. The HTML already says the last known version, so a failed request changes nothing.
    var stableEls = document.querySelectorAll('[data-version="stable"]')
    var betaEls = document.querySelectorAll('[data-version="beta"]')
    var dateEls = document.querySelectorAll('[data-released="stable"]')
    var assetEls = document.querySelectorAll('[data-asset]')
    if (!stableEls.length && !betaEls.length) return
    releases()
      .then(function (list) {
        var stable = list.filter(function (r) { return !r.prerelease })[0]
        if (stable) {
          Array.prototype.forEach.call(stableEls, function (el) { el.textContent = stable.tag_name })
          Array.prototype.forEach.call(dateEls, function (el) {
            el.textContent = shortDate(stable.published_at)
            el.setAttribute('datetime', stable.published_at)
          })
          // Download sizes, from the release's own files.
          Array.prototype.forEach.call(assetEls, function (el) {
            var name = el.getAttribute('data-asset')
            var asset = (stable.assets || []).filter(function (a) { return a.name === name })[0]
            if (asset && asset.size) el.textContent = ' · ' + Math.round(asset.size / 1048576) + ' MB'
          })
        }
        // A beta is "current" only when it is newer than the newest stable release.
        var newest = list[0]
        Array.prototype.forEach.call(betaEls, function (el) {
          var holder = el.closest('[data-beta-holder]')
          if (newest && newest.prerelease) {
            el.textContent = newest.tag_name
            if (holder) holder.hidden = false
          } else if (holder) holder.hidden = true
        })
      })
      .catch(function () {})
  })
})()
