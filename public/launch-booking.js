/* Build 293: the one place the booking page is named. The call button on /pricing carries data-mm-book.
   While BOOKING_URL is blank the button stays as the page wrote it: "Request a call by email".
   Once Lu picks a booking provider, put its https link here and the button becomes "Book a call". */
(function () {
  var BOOKING_URL = "";
  if (!/^https:\/\//.test(BOOKING_URL)) return;
  document.querySelectorAll("[data-mm-book]").forEach(function (a) {
    a.href = BOOKING_URL;
    a.target = "_blank";
    a.rel = "noopener";
    if (a.firstChild && a.firstChild.nodeType === 3) a.firstChild.nodeValue = "Book a call ";
  });
})();
