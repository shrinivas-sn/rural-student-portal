# 🔮 Future Development Plans

This document tracks features that have been discussed but deliberately postponed. These are not required for the current MVP, but may be revisited in the future if project scope or budget expands.

---

## 1. Kannada Language Support & Localization (i18n)
**Status:** Postponed
**Description:** Providing a toggle to switch the entire app interface and dynamic data (student names, addresses, etc.) between English and Kannada.

### Solid Reasons for Postponement:
1. **Dynamic Data Translation Bottleneck:** Translating static UI buttons is easy, but translating dynamic, user-entered student names and addresses is complex. 
2. **UX Friction (The Double Data Entry Problem):** The free method for dynamic translation requires teachers to type everything twice (once in an "English Name" box and once in a "Kannada Name" box). This drastically slows down the workflow and creates a bad user experience for busy staff.
3. **Cost of Automation:** Auto-translating text accurately on the fly without burdening the teacher requires enterprise Machine Translation APIs (like Google Cloud Translation), which are not free and introduce recurring server costs.
4. **Browser Natives:** Most modern smartphone browsers (like Chrome) already offer built-in page translation popups, which provide an acceptable "zero-effort" fallback for users who struggle with English, without requiring structural app changes.
