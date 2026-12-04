// Makes the big download button match your computer, and shows how to
// install right after you click it.
(function () {
  const ua = navigator.userAgent
  const os = /Windows/i.test(ua) ? 'windows' : /Linux|X11/i.test(ua) && !/Android/i.test(ua) ? 'linux' : /Mac/i.test(ua) && !/iPhone|iPad/i.test(ua) ? 'mac' : null
  const button = document.getElementById('download')
  if (!button) return
  const names = { mac: 'Mac', windows: 'Windows', linux: 'Linux' }
  if (os) {
    const link = document.querySelector('[data-os="' + os + '"]')
    if (link) {
      button.href = link.href
      button.textContent = 'Download for ' + names[os]
    }
  } else {
    // Phones and tablets: Lollipop is a computer app.
    button.textContent = 'Get it on your computer'
    button.href = '#install'
  }
  // After the download starts, jump to the install steps for that system.
  button.addEventListener('click', function () {
    if (!os) return
    setTimeout(function () {
      const steps = document.getElementById('install-' + os)
      if (steps) steps.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 400)
  })
})()
