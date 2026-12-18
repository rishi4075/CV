/* ==========================================================================
   TASK 6: JAVASCRIPT INTERACTIVITY AND DOM MANIPULATION
   Part A: contact form validation
   Part B: project filter (extra DOM feature)
   Part C: project detail dialog and toast notifications (more DOM manipulation)

   Why a project filter? A recruiter scanning the CV usually cares about one kind of work.
   Filtering lets them narrow the list instantly with no page reload, and it is a
   good demonstration of reading data attributes and toggling the DOM.
   ========================================================================== */
(function () {
  'use strict';

  /* ======================================================================
     SHARED HELPER: TOAST NOTIFICATION
     Builds a small message element, shows it for a few seconds, then removes it.
     textContent is used (never innerHTML) so text can never be interpreted as markup.
     ====================================================================== */
  const toastRegion = document.getElementById('toast-region');

  function showToast(message, type) {
    if (!toastRegion) return;
    const toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' ' + type : '');
    toast.textContent = message;
    toastRegion.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('is-leaving');
      // Remove after the fade-out finishes; a timeout is used because reduced-motion users have no transition event
      setTimeout(() => toast.remove(), 350);
    }, 4000);
  }

  /* ======================================================================
     PART A: FORM VALIDATION
     "Properly validated" is treated as: required fields present, correct format,
     sensible length, no hidden-field spam, and clear messages the user can act on.
     ====================================================================== */
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');

  if (form) {
    const fields = {
      name:    document.getElementById('name'),
      email:   document.getElementById('email'),
      subject: document.getElementById('subject'),
      message: document.getElementById('message')
    };
    const errorEls = {
      name:    document.getElementById('name-error'),
      email:   document.getElementById('email-error'),
      subject: document.getElementById('subject-error'),
      message: document.getElementById('message-error')
    };
    const counter = document.getElementById('message-count');
    const meter = document.getElementById('message-meter');
    const MESSAGE_MAX = 1000;
    const MESSAGE_MIN = 20;

    /* Email pattern: something@something.tld. A fully RFC-compliant regex is unrealistic,
       so this checks the common shape only. The server (or a confirmation email) is the
       only real proof that an address works. */
    const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    /* Names may contain letters (including accents), spaces, apostrophes, hyphens and dots.
       Unicode property escapes (\p{L}) avoid rejecting names such as "Zoë" or "Müller". */
    const NAME_PATTERN = /^[\p{L}][\p{L}\s'.-]*$/u;

    /* Individual validators return an error message, or an empty string if the value is valid.
       Each value is trimmed first so that whitespace-only input counts as empty. */
    const validators = {
      name(value) {
        const v = value.trim();
        if (!v) return 'Please enter your name.';
        if (v.length < 2) return 'Your name must be at least 2 characters.';
        if (v.length > 60) return 'Your name must be 60 characters or fewer.';
        if (!NAME_PATTERN.test(v)) return 'Names can only contain letters, spaces, hyphens, apostrophes and full stops.';
        return '';
      },
      email(value) {
        const v = value.trim();
        if (!v) return 'Please enter your email address.';
        if (v.length > 254) return 'That email address is too long.';
        if (!EMAIL_PATTERN.test(v)) return 'Please enter a valid email address, for example name@example.com.';
        return '';
      },
      subject(value) {
        return value ? '' : 'Please choose a reason for contact.';
      },
      message(value) {
        const v = value.trim();
        if (!v) return 'Please write a message.';
        if (v.length < MESSAGE_MIN) return `Your message needs at least ${MESSAGE_MIN} characters (currently ${v.length}).`;
        if (v.length > MESSAGE_MAX) return `Your message must be ${MESSAGE_MAX} characters or fewer.`;
        return '';
      }
    };

    /* Show or clear the error for one field. aria-invalid drives both the visual style and screen reader output. */
    function showResult(key, errorMessage, animate) {
      const field = fields[key];
      errorEls[key].textContent = errorMessage;
      field.setAttribute('aria-invalid', errorMessage ? 'true' : 'false');
      if (errorMessage && animate) {
        // Re-trigger the shake animation even if the class is already present
        field.classList.remove('shake');
        void field.offsetWidth;
        field.classList.add('shake');
      }
    }

    function validateField(key, animate) {
      const message = validators[key](fields[key].value);
      showResult(key, message, animate);
      return !message;
    }

    /* Validate a field when the user leaves it ("blur"), rather than on every keystroke,
       so people are not told they are wrong before they have finished typing.
       Once a field has been marked invalid it re-checks on "input" so the error clears as soon as it is fixed. */
    Object.keys(fields).forEach((key) => {
      fields[key].addEventListener('blur', () => {
        // Do not flag an untouched, empty field when someone merely tabs through
        if (fields[key].value !== '' || fields[key].getAttribute('aria-invalid')) validateField(key, false);
      });
      fields[key].addEventListener('input', () => {
        if (fields[key].getAttribute('aria-invalid') === 'true') validateField(key, false);
      });
    });

    // Live character counter helps users stay within the limit before they hit an error
    fields.message.addEventListener('input', () => {
      const length = fields.message.value.length;
      counter.textContent = `${length} / ${MESSAGE_MAX}`;
      counter.style.color = length > MESSAGE_MAX ? 'var(--error)' : '';
      // Visual meter: fills up to the limit and turns red in the last 10 percent
      if (meter) {
        meter.style.width = Math.min(100, (length / MESSAGE_MAX) * 100) + '%';
        meter.classList.toggle('is-near-limit', length > MESSAGE_MAX * 0.9);
      }
    });

    form.addEventListener('submit', (event) => {
      // Always stop the default submit: this site has no back end, so validation and the confirmation are handled here
      event.preventDefault();
      statusEl.textContent = '';
      statusEl.className = 'form-status';

      // Honeypot: real users never see this field, so a filled value means a bot.
      // Pretend success so the bot gets no signal to adapt to.
      if (document.getElementById('website').value.trim() !== '') {
        statusEl.textContent = 'Thank you, your message has been sent.';
        statusEl.classList.add('success');
        form.reset();
        showToast('Thank you, your message has been sent.', 'success');
        return;
      }

      // Validate every field (not stopping at the first failure) so the user sees all problems at once
      const results = Object.keys(fields).map((key) => ({ key, ok: validateField(key, true) }));
      const firstInvalid = results.find((r) => !r.ok);

      if (firstInvalid) {
        statusEl.textContent = 'Please fix the highlighted fields and try again.';
        statusEl.classList.add('error');
        showToast('Some fields need attention.', 'error');
        // Move focus to the first problem so keyboard and screen reader users land in the right place
        fields[firstInvalid.key].focus();
        return;
      }

      /* In a real deployment the cleaned data would be sent to a back end here, for example with fetch('/api/contact', ...).
         GitHub Pages is static hosting, so a confirmation is shown instead. Values are trimmed before use. */
      const payload = {
        name: fields.name.value.trim(),
        email: fields.email.value.trim(),
        subject: fields.subject.value,
        message: fields.message.value.trim()
      };
      console.info('Validated form data (would be sent to a server):', payload);

      statusEl.textContent = `Thank you, ${payload.name.split(' ')[0]}. Your message has been validated and is ready to send.`;
      statusEl.classList.add('success');
      showToast('Message validated. Thank you!', 'success');
      form.reset();
      counter.textContent = `0 / ${MESSAGE_MAX}`;
      if (meter) meter.style.width = '0';
      Object.keys(fields).forEach((key) => {
        fields[key].removeAttribute('aria-invalid');
        errorEls[key].textContent = '';
      });
    });
  }


  /* ======================================================================
     PART B: PROJECT FILTER
     Buttons carry data-filter values and each project <li> carries data-category.
     The "hidden" attribute is used instead of inline styles because it also removes
     the item from the accessibility tree.
     ====================================================================== */
  const filterButtons = document.querySelectorAll('.btn-filter');
  const projectItems = document.querySelectorAll('#project-list > li');
  const filterStatus = document.getElementById('filter-status');

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const selected = button.dataset.filter;
      let shown = 0;

      projectItems.forEach((item) => {
        const match = selected === 'all' || item.dataset.category === selected;
        item.hidden = !match;
        if (match) shown += 1;
      });

      // Keep the visual state and the accessible state in sync
      filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));

      // Announce the result to screen reader users (the live region is visually hidden)
      filterStatus.textContent = `Showing ${shown} ${shown === 1 ? 'project' : 'projects'}.`;
    });
  });

  /* ======================================================================
     PART C: PROJECT DETAIL DIALOG
     Each "View details" button carries its content in data attributes, so the project text lives
     in one place (the HTML) and the script stays generic. Native <dialog>.showModal() handles focus trapping,
     Escape to close, and returning focus to the opener, which would take a lot of fragile code to rebuild by hand.
     ====================================================================== */
  const dialog = document.getElementById('project-dialog');

  if (dialog && typeof dialog.showModal === 'function') {
    const dType = document.getElementById('dialog-type');
    const dTitle = document.getElementById('dialog-title');
    const dDesc = document.getElementById('dialog-desc');
    const dTech = document.getElementById('dialog-tech');
    const dRepo = document.getElementById('dialog-repo');

    document.querySelectorAll('.project-open').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.project-card');
        dType.textContent = btn.dataset.type || '';
        dTitle.textContent = card.querySelector('h3').textContent;
        dDesc.textContent = btn.dataset.details || '';

        // Rebuild the technology chips from the comma separated data attribute; hide the list if there are none
        dTech.replaceChildren();
        const techs = (btn.dataset.tech || '').split(',').map((t) => t.trim()).filter(Boolean);
        techs.forEach((t) => {
          const li = document.createElement('li');
          li.textContent = t;
          dTech.appendChild(li);
        });
        dTech.hidden = techs.length === 0;

        // Only show the repository link if one was provided, and only allow https links
        const repo = btn.dataset.repo || '';
        const validRepo = /^https:\/\//i.test(repo);
        dRepo.hidden = !validRepo;
        if (validRepo) dRepo.href = repo;

        dialog.showModal();
      });
    });

    document.getElementById('dialog-close').addEventListener('click', () => dialog.close());

    // Clicking the dark backdrop (which counts as a click on the dialog element itself) closes it
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  } else {
    // Very old browsers: hide the buttons because the same text is already visible on the cards
    document.querySelectorAll('.project-open').forEach((btn) => { btn.hidden = true; });
  }

  /* LIMITATIONS AND IMPROVEMENTS (for the written report):
     - Client-side validation is a convenience only; any real back end must re-validate everything.
     - The email regex accepts some addresses that do not exist and rejects a few exotic valid ones.
     - The filter state is not stored in the URL, so it resets on refresh; URL hashes or query strings could preserve it.
     - The dialog content comes from data attributes; for many projects, a JSON file loaded with fetch would scale better.
   - Adding more categories would mean generating the buttons from the data rather than writing them by hand. */
})();
