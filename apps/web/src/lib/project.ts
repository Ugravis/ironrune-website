/** Project links and team, shared by the footer and the team page. */
export const SPARKLY_URL = "https://sparkly.lbalocchi.fr/p/ironrune";
export const GITHUB_URL = "https://github.com/Ugravis/ironrune-website";
export const MMI_URL =
  "https://www.univ-reims.fr/iut-troyes/formations/b.u.t./metiers-du-multimedia-et-de-l-internet/b.u.t.-mmi,27547,45068.html";

/** Player survey (Google Form): public answer link, and the admin editor with the responses. */
export const SURVEY_URL = "https://forms.gle/Kcf4zkm3SNJNxe4N9";
export const SURVEY_EDIT_URL = "https://docs.google.com/forms/d/1jcDMTdpxK-At2VDo2XAVGHSsWBzJ4yfVQqSdA2S7PyQ/edit";

export const AUTHORS = [
  { name: "Valentin Babic", url: "https://www.linkedin.com/in/valentin-babic/" },
  { name: "Etan Laurent", url: "https://www.linkedin.com/in/etan-laurent-1992ab332/" },
  { name: "Ulysse Pennetier", url: "https://www.linkedin.com/in/ulysse-pennetier/" },
] as const;

/** Main navigation, in display order (keys of the `Nav` messages and routes). */
export const NAV = ["leaderboard", "stats", "lore", "levels", "bestiary", "team", "reviews"] as const;
