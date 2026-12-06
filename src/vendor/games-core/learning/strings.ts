// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Registers the Learning-mode strings (prompts, explanations, UI) for every supported language. */
import { addTranslations } from "../i18n";
import { EN } from "./strings.en";
import { PL } from "./strings.pl";
import { UK } from "./strings.uk";
import { ES } from "./strings.es";
import { DE } from "./strings.de";

addTranslations({ en: EN, pl: PL, uk: UK, es: ES, de: DE });
