/** Our other apps for the "More from us" card (vendored core promo.ts). DreamPick TV shares Sleigh Run's live list
 *  (sleighrun.probooking.app/promo.json; core never promotes an app to itself). This list is the fallback before the
 *  first download or with no network. Icons are bundled in public/promo/. */
export const PROMO_URL = "https://sleighrun.probooking.app/promo.json";

/** @type {import("../vendor/games-core/promo").PromoApp[]} */
export const PROMO_APPS = [
  {
    id: "sleighrun", name: "Santa's Sleigh Run: Gift Drop", icon: "promo/sleighrun.png", ios: "6833488020",
    text: {
      en: "Fly Santa's sleigh and drop presents down the chimneys.",
      pl: "Leć saniami Mikołaja i wrzucaj prezenty do kominów.",
      uk: "Керуй санями Санти й кидай подарунки в димарі.",
      es: "Vuela el trineo de Papá Noel y lanza regalos por las chimeneas.",
      de: "Flieg den Schlitten des Weihnachtsmanns und wirf Geschenke in die Schornsteine.",
    },
  },
  {
    id: "santalive", name: "Santa Live: Video Call", icon: "promo/santalive.png", ios: "6841071856",
    text: {
      en: "A live video call with Santa, who knows your child's name.",
      pl: "Rozmowa wideo na żywo z Mikołajem, który zna imię Twojego dziecka.",
      uk: "Живий відеодзвінок із Сантою, який знає ім'я вашої дитини.",
      es: "Una videollamada en directo con Papá Noel, que sabe el nombre de tu hijo.",
      de: "Ein Live-Videoanruf mit dem Weihnachtsmann, der den Namen Ihres Kindes kennt.",
    },
  },
  {
    id: "hohohello", name: "Ho Ho Hello: Video from Santa", icon: "promo/hohohello.png", ios: "6839141229",
    text: {
      en: "A personal video from Santa that says your child's name.",
      pl: "Osobiste wideo od Mikołaja z imieniem Twojego dziecka.",
      uk: "Персональне відео від Санти з ім'ям вашої дитини.",
      es: "Un vídeo personal de Papá Noel que dice el nombre de tu hijo.",
      de: "Ein persönliches Video vom Weihnachtsmann mit dem Namen Ihres Kindes.",
    },
  },
];
