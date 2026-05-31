console.log("CONTENT SCRIPT IS RUNNING");

const extractReviewsFromSite = () => {
  const selectors = ["[data-hook='reviewRichContentContainer']"];

  let reviews = [];

  selectors.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      const text = el.innerText?.trim();

      if (text && text.length > 20) {
        reviews.push(text);
      }
    });
  });

  return [...new Set(reviews)].slice(0, 50);
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "getReviews") {
    const reviews = extractReviewsFromSite();
    sendResponse({ reviews });
  }

  return true;
});
