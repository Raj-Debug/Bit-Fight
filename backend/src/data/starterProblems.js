const starterProblems = [
  {
    title: "Two Sum",
    slug: "two-sum",
    description: `Given an array of integers \`nums\` and an integer \`target\`, find the indices of the two numbers that add up to \`target\`.

Exactly one valid pair exists in every test case, and each element may be used only once. The order of the two indices in the answer is fixed: print the smaller index first.

**Input format**
\`\`\`
n
nums[0] nums[1] ... nums[n-1]
target
\`\`\`

- Line 1: an integer \`n\` — the number of elements.
- Line 2: \`n\` space-separated integers.
- Line 3: an integer \`target\`.

**Output format**
\`\`\`
i j
\`\`\`

Two 0-based indices separated by a single space, with \`i < j\`.

**Constraints**
- 2 <= n <= 10000
- -10^9 <= nums[i], target <= 10^9`,
    difficulty: "easy",
    tags: ["array", "hash-table"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "4\n2 7 11 15\n9",
        output: "0 1",
        explanation: `nums[0] + nums[1] = 2 + 7 = 9, so the indices are 0 and 1.`,
      },
      {
        input: "3\n3 2 4\n6",
        output: "1 2",
        explanation: `nums[1] + nums[2] = 2 + 4 = 6, so the indices are 1 and 2.`,
      },
    ],
    hiddenTestCases: [
      { input: "2\n-3 4\n1", output: "0 1" },
      { input: "5\n-1 -2 -3 -4 -5\n-8", output: "2 4" },
      { input: "4\n0 4 3 0\n0", output: "0 3" },
      { input: "2\n1 2\n3", output: "0 1" },
      { input: "6\n11 15 2 7 1 9\n9", output: "2 3" },
    ],
  },
  {
    title: "Valid Palindrome",
    slug: "valid-palindrome",
    description: `Given a string \`s\`, determine whether it is a palindrome after keeping only alphanumeric characters and ignoring letter case.

Note that a string with no alphanumeric characters at all, such as \`".,"\`, is considered a palindrome.

**Input format**
A single line containing the non-empty string \`s\`. The line may include letters, digits, spaces, and punctuation.

**Output format**
\`\`\`
true|false
\`\`\`

Print \`true\` if \`s\` is a palindrome under the rules above, otherwise print \`false\`.

**Constraints**
- 1 <= s.length <= 200000`,
    difficulty: "easy",
    tags: ["two-pointers", "string"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "A man, a plan, a canal: Panama",
        output: "true",
        explanation: `After removing non-alphanumeric characters and lowercasing, the string becomes "amanaplanacanalpanama", which reads the same forwards and backwards.`,
      },
      {
        input: "race a car",
        output: "false",
        explanation: `The normalized string is "raceacar", which is not a palindrome.`,
      },
    ],
    hiddenTestCases: [
      { input: "a", output: "true" },
      { input: ".,", output: "true" },
      { input: "0P", output: "false" },
      { input: "12321", output: "true" },
      { input: "Was it a car or a cat I saw?", output: "true" },
    ],
  },
  {
    title: "Maximum Subarray Sum",
    slug: "maximum-subarray-sum",
    description: `Given an array of \`n\` integers, find the maximum possible sum of a non-empty contiguous subarray.

**Input format**
\`\`\`
n
nums[0] nums[1] ... nums[n-1]
\`\`\`

- Line 1: an integer \`n\`.
- Line 2: \`n\` space-separated integers.

**Output format**
A single integer — the largest sum of any non-empty contiguous subarray.

**Constraints**
- 1 <= n <= 100000
- -10000 <= nums[i] <= 10000`,
    difficulty: "easy",
    tags: ["array", "dynamic-programming"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "9\n-2 1 -3 4 -1 2 1 -5 4",
        output: "6",
        explanation: `The subarray [4, -1, 2, 1] has the largest sum, 6.`,
      },
      {
        input: "5\n5 4 -1 7 8",
        output: "23",
        explanation: `The whole array sums to 5 + 4 - 1 + 7 + 8 = 23, which is the maximum.`,
      },
    ],
    hiddenTestCases: [
      { input: "1\n-5", output: "-5" },
      { input: "3\n-3 -1 -2", output: "-1" },
      { input: "2\n-1 0", output: "0" },
      { input: "4\n1 2 3 4", output: "10" },
      { input: "6\n1 -2 3 4 -1 2", output: "8" },
    ],
  },
  {
    title: "Valid Parentheses",
    slug: "valid-parentheses",
    description: `Given a string \`s\` made only of the characters \`(\`, \`)\`, \`{\`, \`}\`, \`[\` and \`]\`, determine whether the brackets are balanced.

A string is balanced when every opening bracket is closed by the same type of bracket, in the correct order, and no closing bracket appears without a matching opening bracket.

**Input format**
A single line containing the non-empty string \`s\`.

**Output format**
\`\`\`
true|false
\`\`\`

Print \`true\` if the brackets are balanced, otherwise print \`false\`.

**Constraints**
- 1 <= s.length <= 10000
- \`s\` contains only the six bracket characters.`,
    difficulty: "easy",
    tags: ["stack", "string"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "()[]{}",
        output: "true",
        explanation: `Each opening bracket is closed by the matching bracket in order.`,
      },
      {
        input: "(]",
        output: "false",
        explanation: `The closing bracket ] does not match the opening bracket (.`,
      },
    ],
    hiddenTestCases: [
      { input: "][", output: "false" },
      { input: "(", output: "false" },
      { input: "{[]}", output: "true" },
      { input: "([)]", output: "false" },
      { input: "((", output: "false" },
    ],
  },
  {
    title: "Binary Search",
    slug: "binary-search",
    description: `Given an array of distinct integers sorted in strictly increasing order and a \`target\` value, return the 0-based index of \`target\` in the array, or \`-1\` if it is not present.

**Input format**
\`\`\`
n
nums[0] nums[1] ... nums[n-1]
target
\`\`\`

- Line 1: an integer \`n\`.
- Line 2: \`n\` distinct integers in strictly increasing order.
- Line 3: an integer \`target\`.

**Output format**
A single integer — the index of \`target\`, or \`-1\` if \`target\` does not appear.

**Constraints**
- 1 <= n <= 100000
- -10000 <= nums[i], target <= 10000
- nums is strictly increasing, so there are no duplicates.`,
    difficulty: "easy",
    tags: ["array", "binary-search"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "6\n1 3 5 7 9 11\n7",
        output: "3",
        explanation: `target 7 is at 0-based index 3.`,
      },
      {
        input: "5\n-10 -3 0 5 9\n9",
        output: "4",
        explanation: `target 9 is at 0-based index 4.`,
      },
    ],
    hiddenTestCases: [
      { input: "1\n1\n1", output: "0" },
      { input: "1\n1\n2", output: "-1" },
      { input: "5\n-10 -3 0 5 9\n-10", output: "0" },
      { input: "4\n2 4 6 8\n5", output: "-1" },
      { input: "7\n-5 -2 0 1 3 7 10\n-2", output: "1" },
    ],
  },
  {
    title: "Best Time to Buy and Sell Stock",
    slug: "best-time-to-buy-and-sell-stock",
    description: `You are given an array \`prices\` where \`prices[i]\` is the price of a stock on day \`i\`. You may complete at most one transaction: buy on some day and sell on a strictly later day. Return the maximum profit, or \`0\` if no profitable transaction is possible.

**Input format**
\`\`\`
n
prices[0] prices[1] ... prices[n-1]
\`\`\`

- Line 1: an integer \`n\`.
- Line 2: \`n\` space-separated integers.

**Output format**
A single integer — the maximum profit, or \`0\` if none exists.

**Constraints**
- 1 <= n <= 100000
- 0 <= prices[i] <= 10000`,
    difficulty: "easy",
    tags: ["array", "dynamic-programming"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "6\n7 1 5 3 6 4",
        output: "5",
        explanation: `Buy at price 1 and sell at a later price 6, giving a profit of 5.`,
      },
      {
        input: "5\n7 6 4 3 1",
        output: "0",
        explanation: `Prices only decrease, so no profitable transaction is possible.`,
      },
    ],
    hiddenTestCases: [
      { input: "1\n5", output: "0" },
      { input: "4\n3 3 3 3", output: "0" },
      { input: "5\n5 4 3 2 10", output: "8" },
      { input: "2\n1 2", output: "1" },
      { input: "5\n1 2 3 4 5", output: "4" },
    ],
  },
  {
    title: "Climbing Stairs",
    slug: "climbing-stairs",
    description: `You are climbing a staircase with \`n\` steps. Each move you may climb either 1 or 2 steps. Return the number of distinct ways to reach the top.

**Input format**
A single line containing the integer \`n\`.

**Output format**
A single integer — the number of distinct ways to climb \`n\` steps.

**Constraints**
- 1 <= n <= 45`,
    difficulty: "easy",
    tags: ["math", "dynamic-programming"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "2",
        output: "2",
        explanation: `The two ways are 1 + 1 and 2.`,
      },
      {
        input: "3",
        output: "3",
        explanation: `The three ways are 1 + 1 + 1, 1 + 2 and 2 + 1.`,
      },
    ],
    hiddenTestCases: [
      { input: "1", output: "1" },
      { input: "4", output: "5" },
      { input: "5", output: "8" },
      { input: "10", output: "89" },
      { input: "45", output: "1836311903" },
    ],
  },
  {
    title: "Longest Substring Without Repeating Characters",
    slug: "longest-substring-without-repeating-characters",
    description: `Given a string \`s\`, find the length of the longest substring that contains no repeated characters. A string of length 1 has answer \`1\`.

**Input format**
A single line containing the non-empty string \`s\`.

**Output format**
A single integer — the length of the longest substring without repeating characters.

**Constraints**
- 1 <= s.length <= 50000
- \`s\` consists of printable ASCII characters.`,
    difficulty: "medium",
    tags: ["hash-table", "string", "sliding-window"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "abcabcbb",
        output: "3",
        explanation: `The longest substring without repeating characters is "abc", with length 3.`,
      },
      {
        input: "bbbbb",
        output: "1",
        explanation: `The longest substring without repeating characters is "b", with length 1.`,
      },
    ],
    hiddenTestCases: [
      { input: "a", output: "1" },
      { input: "tmmzuxt", output: "5" },
      { input: "pwwkew", output: "3" },
      { input: "abba", output: "2" },
      { input: "dvdf", output: "3" },
    ],
  },
  {
    title: "Coin Change",
    slug: "coin-change",
    description: `You are given coin denominations and an \`amount\`. Using any number of coins of each denomination, return the fewest coins needed to make \`amount\`, or \`-1\` if it is impossible. Making \`0\` requires \`0\` coins.

**Input format**
\`\`\`
n
coins[0] coins[1] ... coins[n-1]
amount
\`\`\`

- Line 1: an integer \`n\` — the number of coin denominations.
- Line 2: \`n\` distinct positive integers.
- Line 3: an integer \`amount\`.

**Output format**
A single integer — the minimum number of coins, or \`-1\` if the amount cannot be made.

**Constraints**
- 1 <= n <= 12
- 1 <= coins[i] <= 10000
- 0 <= amount <= 10000`,
    difficulty: "medium",
    tags: ["array", "dynamic-programming"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "3\n1 2 5\n11",
        output: "3",
        explanation: `11 = 5 + 5 + 1 uses 3 coins, which is the minimum.`,
      },
      {
        input: "1\n2\n3",
        output: "-1",
        explanation: `3 cannot be formed using only coins of value 2.`,
      },
    ],
    hiddenTestCases: [
      { input: "1\n1\n0", output: "0" },
      { input: "2\n2 5\n3", output: "-1" },
      { input: "2\n3 7\n21", output: "3" },
      { input: "4\n1 5 10 25\n63", output: "6" },
      { input: "4\n186 419 83 408\n6249", output: "20" },
    ],
  },
  {
    title: "Product of Array Except Self",
    slug: "product-of-array-except-self",
    description: `Given an array \`nums\` of \`n\` integers, return an array \`answer\` where \`answer[i]\` is the product of all elements of \`nums\` except \`nums[i]\`.

**Input format**
\`\`\`
n
nums[0] nums[1] ... nums[n-1]
\`\`\`

- Line 1: an integer \`n\`.
- Line 2: \`n\` space-separated integers.

**Output format**
\`\`\`
answer[0] answer[1] ... answer[n-1]
\`\`\`

\`n\` space-separated integers.

**Constraints**
- 2 <= n <= 100000
- -30 <= nums[i] <= 30
- It is guaranteed that every \`answer[i]\` fits in a 64-bit signed integer.`,
    difficulty: "medium",
    tags: ["array", "prefix-sum"],
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: [
      {
        input: "4\n1 2 3 4",
        output: "24 12 8 6",
        explanation: `answer[0] = 2 * 3 * 4 = 24, answer[1] = 1 * 3 * 4 = 12, answer[2] = 1 * 2 * 4 = 8, answer[3] = 1 * 2 * 3 = 6.`,
      },
      {
        input: "5\n-1 1 0 -3 3",
        output: "0 0 9 0 0",
        explanation: `The array contains a single zero at index 2. Every answer except answer[2] multiplies by that zero and is therefore 0. answer[2] excludes the zero, so it is (-1) * 1 * (-3) * 3 = 9.`,
      },
    ],
    hiddenTestCases: [
      { input: "2\n1 2", output: "2 1" },
      { input: "3\n0 0 3", output: "0 0 0" },
      { input: "4\n-1 -2 -3 -4", output: "-24 -12 -8 -6" },
      { input: "5\n1 0 2 3 4", output: "0 24 0 0 0" },
      { input: "3\n2 3 4", output: "12 8 6" },
    ],
  },
];

export default starterProblems;
