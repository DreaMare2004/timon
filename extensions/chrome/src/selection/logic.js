// The decisions of the selection bubble, apart from the DOM so a test can load this file as it is. It is a classic
// script (a content script cannot be a module) and shares its page-side world with content.js only.
// What this file settles, in one place: what may be read from the page, and what never is.
var TimonBubbleLogic = (function () {
  var MIN_CHARS = 3;
  var MAX_CHARS = 20000;
  // A field that holds a secret, by what it declares about itself: never read, whatever the settings say.
  var SENSITIVE_NAME = /pass(word|wd|code|phrase)?|pwd|secret|token|card|cc-?(num|number|csc|exp)|cvv|cvc|iban|\botp\b|\bpin\b|ssn|security.?code/i;
  var SENSITIVE_AUTOCOMPLETE = /(^|\s)(cc-[a-z-]+|current-password|new-password|one-time-code)(\s|$)/i;
  var TEXT_INPUT_TYPES = ['text', 'search', 'url', 'tel', 'email', ''];

  /** A plain description of an element, so the rules below never touch the page's objects. */
  function describe(el) {
    if (!el || !el.tagName) return null;
    var attr = function (n) { return typeof el.getAttribute === 'function' ? el.getAttribute(n) || '' : ''; };
    return {
      tag: String(el.tagName).toLowerCase(),
      type: String(el.type || attr('type') || '').toLowerCase(),
      autocomplete: attr('autocomplete'),
      name: attr('name') + ' ' + attr('id') + ' ' + attr('aria-label') + ' ' + attr('placeholder'),
      editable: el.isContentEditable === true,
    };
  }

  /** Whether the described field holds a secret (a password, a card, a code). */
  function isSensitive(d) {
    if (!d) return false;
    if (d.type === 'password') return true;
    if (SENSITIVE_AUTOCOMPLETE.test(d.autocomplete)) return true;
    return SENSITIVE_NAME.test(d.name);
  }

  function isField(d) {
    return !!d && (d.tag === 'input' || d.tag === 'textarea' || d.tag === 'select' || d.editable);
  }

  /**
   * Where the selection lives: 'page' (plain content), 'field' (a text field or an editable area, only when the
   * person allowed it), or 'never' (a secret, or a field that is not text). `chain` is the described elements from
   * the one holding the selection up to the root: a secret anywhere in it settles it.
   */
  function whereSelected(chain, allowFields) {
    var elements = (chain || []).filter(Boolean);
    if (elements.some(isSensitive)) return 'never';
    var field = elements.find(isField);
    if (!field) return 'page';
    if (field.tag === 'select') return 'never';
    if (field.tag === 'input' && TEXT_INPUT_TYPES.indexOf(field.type) === -1) return 'never';
    return allowFields ? 'field' : 'never';
  }

  /** The selected text when it is worth a bubble: trimmed, long enough, cut at the ceiling. */
  function acceptText(raw) {
    var text = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    if (text.length < MIN_CHARS) return null;
    return text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;
  }

  /** Where the button sits: under the end of the selection, kept inside the window. */
  function place(rect, view, size) {
    var gap = 8;
    var left = Math.min(Math.max(rect.right - size.width / 2, gap), Math.max(gap, view.width - size.width - gap));
    var below = rect.bottom + gap;
    var top = below + size.height + gap <= view.height ? below : Math.max(gap, rect.top - size.height - gap);
    return { left: Math.round(left), top: Math.round(top) };
  }

  /** A card taller than the room under the button opens upward, or is pinned to the top of the window. */
  function placeCard(anchor, view, size) {
    var gap = 8;
    var left = Math.min(Math.max(anchor.left, gap), Math.max(gap, view.width - size.width - gap));
    var top = anchor.top + size.height + gap <= view.height ? anchor.top : Math.max(gap, anchor.top - size.height - 36);
    return { left: Math.round(left), top: Math.round(top) };
  }

  /** The scheme the card wears: the person's choice in Timon's settings; "like Timon" takes Timon's, the system's while unknown. */
  function resolveScheme(appearance, systemDark) {
    var mode = appearance && appearance.mode;
    var scheme = appearance && appearance.scheme;
    if (mode === 'light' || mode === 'dark') return mode;
    if (mode === 'system' || (scheme !== 'light' && scheme !== 'dark')) return systemDark ? 'dark' : 'light';
    return scheme;
  }

  return { resolveScheme: resolveScheme, MIN_CHARS: MIN_CHARS, MAX_CHARS: MAX_CHARS, describe: describe, isSensitive: isSensitive, whereSelected: whereSelected, acceptText: acceptText, place: place, placeCard: placeCard };
})();
