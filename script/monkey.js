// ==UserScript==
// @name         Keep submitAction buttons enabled (BisesBA)
// @namespace    http://tampermonkey.net/
// @version      2025-10-07
// @description  Prevent the page timer from disabling the submit button (.submitAction-btn / .clickButton) on the QuestionImageRubric page.
// @author       you
// @match        https://emr.bisesba.edu.pk/QuestionImageRubric/Index/D81A4BBBFEB7D08D*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=edu.pk
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
    'use strict';
    const selector = '.submitAction-btn.clickButton, .clickButton';

    function tryPatchJQuery() {
        try {
            if (window.jQuery && !window.__enableButton_jqPatched) {
                window.__enableButton_originalProp = window.jQuery.fn.prop;
                window.jQuery.fn.prop = function (name, value) {
                    if (arguments.length > 1 && name === 'disabled') {
                        try {
                            if (this.is && this.is(selector)) {
                                return this;
                            }
                        } catch (e) { }
                    }
                    return window.__enableButton_originalProp.apply(this, arguments);
                };
                window.__enableButton_jqPatched = true;
                console.log('[enable-button] patched jQuery.prop for', selector);
            }
        } catch (e) {
            console.warn('[enable-button] jQuery patch failed', e);
        }
    }

    tryPatchJQuery();
    new MutationObserver(() => tryPatchJQuery()).observe(document.documentElement || document, { childList: true, subtree: true });

    if (!window.__enableButton_orig_setAttribute) {
        window.__enableButton_orig_setAttribute = Element.prototype.setAttribute;
        Element.prototype.setAttribute = function (name, value) {
            try {
                if (name && name.toLowerCase() === 'disabled' && this.matches && this.matches(selector)) {
                    return;
                }
            } catch (e) { }
            return window.__enableButton_orig_setAttribute.apply(this, arguments);
        };
        console.log('[enable-button] patched Element.prototype.setAttribute');
    }

    const mo = new MutationObserver(function (mutations) {
        mutations.forEach(function (m) {
            if (m.type === 'attributes' && m.attributeName === 'disabled') {
                try {
                    const el = m.target;
                    if (el.matches && el.matches(selector)) {
                        el.removeAttribute('disabled');
                        el.disabled = false;
                        console.log('[enable-button] removed disabled from', el);
                    }
                } catch (e) { }
            }
        });
    });
    function startObserver() {
        if (!document.documentElement) return setTimeout(startObserver, 50);
        mo.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['disabled'] });
    }
    startObserver();

    function ensureEnabled() {
        document.querySelectorAll(selector).forEach(function (b) {
            try { b.removeAttribute('disabled'); b.disabled = false; } catch (e) { }
            try {
                if (!b.__enable_locked) {
                    Object.defineProperty(b, 'disabled', {
                        configurable: true,
                        enumerable: true,
                        get: function () { return false; },
                        set: function (v) { /* ignore */ }
                    });
                    b.__enable_locked = true;
                }
            } catch (e) { }
        });
    }
    ensureEnabled();
    const interval = setInterval(ensureEnabled, 800);
    document.addEventListener('DOMContentLoaded', ensureEnabled);

    console.log('[enable-button] userscript active for', selector);
})();