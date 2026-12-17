/* ==========================================================================
   SA · Contact Form (sections/sa-contact-form.liquid)
   Progressive enhancement for Shopify {% form 'contact' %}:
   client validation, submitting state, and smooth scroll on form feedback.
   ========================================================================== */
(() => {
  if (customElements.get('sa-contact-form')) return;

  class SAContactForm extends HTMLElement {
    connectedCallback() {
      this.form = this.querySelector('form.sa-cf__form');
      if (!this.form) return;
      this.form.setAttribute('novalidate', '');

      this.emailInput = this.form.querySelector('input[type="email"]');
      this.bodyInput = this.form.querySelector('textarea[name="contact[body]"]');
      this.submitBtn = this.form.querySelector('[data-sa-cf-submit]');
      this.submitLabel = this.submitBtn?.querySelector('.sa-cf__submit-label');
      this.errBox = this.form.querySelector('[data-sa-cf-err]');

      this.cleanups = [];

      const clearInvalid = (el) => {
        el.classList.remove('is-invalid');
        if (this.errBox) this.errBox.textContent = '';
      };

      [this.emailInput, this.bodyInput].forEach((field) => {
        if (!field) return;
        const onInput = () => clearInvalid(field);
        field.addEventListener('input', onInput);
        this.cleanups.push(() => field.removeEventListener('input', onInput));
      });

      const onSubmit = (ev) => {
        if (this.errBox) this.errBox.textContent = '';
        let invalid = false;

        if (this.emailInput) {
          const v = this.emailInput.value.trim();
          const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
          if (!emailOk) {
            this.emailInput.classList.add('is-invalid');
            this.emailInput.focus();
            invalid = true;
          }
        }

        if (!invalid && this.bodyInput && !this.bodyInput.value.trim()) {
          this.bodyInput.classList.add('is-invalid');
          this.bodyInput.focus();
          invalid = true;
        }

        if (invalid) {
          ev.preventDefault();
          if (this.errBox) {
            this.errBox.textContent = this.dataset.validationMsg || 'Please enter a valid email address and your message.';
          }
          return;
        }

        if (this.submitBtn) {
          this.submitBtn.classList.add('is-submitting');
          this.submitBtn.setAttribute('aria-busy', 'true');
          if (this.submitLabel && this.dataset.sendingLabel) {
            this.submitLabel.textContent = this.dataset.sendingLabel;
          }
        }
      };

      this.form.addEventListener('submit', onSubmit);
      this.cleanups.push(() => this.form.removeEventListener('submit', onSubmit));
    }

    disconnectedCallback() {
      this.cleanups?.forEach((fn) => fn());
      this.cleanups = [];
    }
  }

  customElements.define('sa-contact-form', SAContactForm);
})();
