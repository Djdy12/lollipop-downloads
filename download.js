// Makes the big download button match your computer, and shows how to
// install right after you click it. Used on Home and Download.
;(function () {
  const ua = navigator.userAgent
  const os = /Windows/i.test(ua) ? 'windows' : /Linux|X11/i.test(ua) && !/Android/i.test(ua) ? 'linux' : /Mac/i.test(ua) && !/iPhone|iPad/i.test(ua) ? 'mac' : null
  const names = { mac: 'Mac', windows: 'Windows', linux: 'Linux' }

  // Download page: point out the card for this computer.
  if (os) {
    const card = document.querySelector('[data-platform="' + os + '"]')
    if (card) card.classList.add('yours')
  }

  const button = document.getElementById('download')
  if (!button) return
  if (os) {
    const link = document.querySelector('[data-os="' + os + '"]')
    if (link) {
      button.href = link.href
      button.lastChild.textContent = 'Download for ' + names[os]
    }
  } else {
    // Phones and tablets: Lollipop is a computer app.
    button.lastChild.textContent = 'Get it on your computer'
    button.href = 'download.html'
  }
  // After the download starts, show the install steps for that system:
  // scroll to them on the Download page, or offer a link to them elsewhere.
  button.addEventListener('click', function () {
    if (!os) return
    setTimeout(function () {
      const steps = document.getElementById('install-' + os)
      if (steps) return steps.scrollIntoView({ block: 'start' })
      const next = document.querySelector('[data-download-next]')
      if (next) {
        const a = next.querySelector('a')
        a.href = 'download.html#install-' + os
        a.textContent = 'How to install on ' + names[os]
        next.hidden = false
      }
    }, 400)
  })
})()
