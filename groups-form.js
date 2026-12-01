// Large group inquiry form. Sends each inquiry to info@barbokeh.com through FormSubmit.
(function () {
  var ENDPOINT = 'https://formsubmit.co/ajax/info@barbokeh.com';
  var form = document.getElementById('groups-form');
  if (!form) return;
  var status = form.querySelector('.groups-status');
  var button = form.querySelector('button[type="submit"]');
  var date = form.querySelector('#g-date');

  var d = new Date();
  date.min = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  function say(msg, kind) {
    status.textContent = msg;
    status.className = 'groups-status' + (kind ? ' is-' + kind : '');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add('was-checked');
      var bad = form.querySelector(':invalid');
      if (bad) bad.focus();
      say('Please fill in the highlighted fields.', 'error');
      return;
    }
    var f = new FormData(form);
    if (f.get('_honey')) return;
    var payload = {
      _subject: 'Large group inquiry: ' + f.get('name') + ', party of ' + f.get('party_size') + ', ' + f.get('date'),
      _template: 'table',
      _captcha: 'false',
      _replyto: f.get('email'),
      Name: f.get('name'),
      Email: f.get('email'),
      Phone: f.get('phone') || '-',
      'Party size': f.get('party_size'),
      Date: f.get('date'),
      Time: f.get('time'),
      Occasion: f.get('occasion') || '-',
      Notes: f.get('notes') || '-',
    };
    button.disabled = true;
    say('Sending...');
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || String(res.j.success) !== 'true') throw new Error(res.j.message || 'failed');
        form.reset();
        form.classList.remove('was-checked');
        say("Thanks! Your inquiry is in. We'll reply by email soon.", 'ok');
      })
      .catch(function () {
        say('Sorry, that did not send. Please email info@barbokeh.com or call (416) 461-5295.', 'error');
      })
      .then(function () { button.disabled = false; });
  });
})();
