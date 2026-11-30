const K_FACTOR = 32;

export function calculateEloDelta(ratingA, ratingB, scoreA) {
  // Chance Player A is expected to win (between 0 and 1)
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));

  // Points gained or lost (rounded to whole number)
  const deltaA = Math.round(K_FACTOR * (scoreA - expectedA));
  const deltaB = -deltaA;

  return { deltaA, deltaB };
}