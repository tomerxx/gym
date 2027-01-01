/*
 * מחשב רגיל: Windows, מק, לינוקס או Chromebook.
 * הדפדפנים של הטלוויזיות (אנדרואיד, סמסונג, LG) מזדהים אחרת, ולכן לא נכללים כאן.
 */
export const IS_COMPUTER =
  /Windows NT|Macintosh|X11;/.test(navigator.userAgent) &&
  !/Android|TV|Tizen|Web0S/i.test(navigator.userAgent);
