/**
 * UI strings only. Every piece of *content* comes from the database — this file
 * holds chrome like button labels and section headings, in one place.
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./en.json";

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
