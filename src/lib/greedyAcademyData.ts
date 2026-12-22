export type ProblemPlatform = 'LeetCode' | 'HackerRank' | 'GeeksforGeeks';
export type ProblemDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface GreedyProblemLink {
  id: string;
  title: string;
  platform: ProblemPlatform;
  difficulty: ProblemDifficulty;
  pattern: string;
  url: string;
  whySimilar: string;
  hints: string[];
  targetComplexity: string;
}

export const GREEDY_PROBLEMS: GreedyProblemLink[] = [
  {
    id: 'lc-860',
    title: 'Lemonade Change',
    platform: 'LeetCode',
    difficulty: 'Easy',
    pattern: 'Currency Greedy',
    url: 'https://leetcode.com/problems/lemonade-change/',
    whySimilar: 'Direct denomination dispensing with limited $5, $10, and $20 bills.',
    hints: [
      'Track exact counts of $5 and $10 notes as each customer pays.',
      'For a $20 bill, greedily hand back one $10 + one $5 before using three $5 bills — keeping $5 notes preserves flexibility.',
    ],
    targetComplexity: 'O(n) time · O(1) space',
  },
  {
    id: 'lc-322',
    title: 'Coin Change (Non-Canonical Contrast)',
    platform: 'LeetCode',
    difficulty: 'Medium',
    pattern: 'DP vs Greedy',
    url: 'https://leetcode.com/problems/coin-change/',
    whySimilar: 'Shows the exact boundary where greedy fails on arbitrary denominations like [1, 3, 4] for target 6.',
    hints: [
      'Test your greedy logic on coins [1, 3, 4] and amount 6 — notice why 4+1+1 loses to 3+3.',
      'Define state dp[x] as minimum coins needed to form sum x, building bottom-up from 0 to amount.',
    ],
    targetComplexity: 'O(amount × coins) time · O(amount) space',
  },
  {
    id: 'lc-455',
    title: 'Assign Cookies',
    platform: 'LeetCode',
    difficulty: 'Easy',
    pattern: 'Two-Pointer Greedy',
    url: 'https://leetcode.com/problems/assign-cookies/',
    whySimilar: 'Matches smallest sufficient resource to each demand greedily without wasting capacity.',
    hints: [
      'Sort both greed factors and cookie sizes in ascending order.',
      'Give the smallest cookie that satisfies the least greedy remaining child using two pointers.',
    ],
    targetComplexity: 'O(n log n) time · O(1) extra space',
  },
  {
    id: 'lc-134',
    title: 'Gas Station',
    platform: 'LeetCode',
    difficulty: 'Medium',
    pattern: 'Prefix Reset Greedy',
    url: 'https://leetcode.com/problems/gas-station/',
    whySimilar: 'Eliminates impossible starting states in a single linear greedy pass.',
    hints: [
      'First verify if total gas >= total cost; if not, no tour is possible.',
      'Whenever running tank balance drops below 0 at index i, reset start to i + 1 and clear the running tank.',
    ],
    targetComplexity: 'O(n) time · O(1) space',
  },
  {
    id: 'lc-55',
    title: 'Jump Game',
    platform: 'LeetCode',
    difficulty: 'Medium',
    pattern: 'Max-Reach Greedy',
    url: 'https://leetcode.com/problems/jump-game/',
    whySimilar: 'Maintains a single greedy frontier representing the furthest reachable state.',
    hints: [
      'Store maxReach = 0 and scan indices from left to right.',
      'If current index ever exceeds maxReach, the end is unreachable; otherwise update maxReach = max(maxReach, i + nums[i]).',
    ],
    targetComplexity: 'O(n) time · O(1) space',
  },
  {
    id: 'lc-45',
    title: 'Jump Game II',
    platform: 'LeetCode',
    difficulty: 'Medium',
    pattern: 'Minimum Steps Greedy',
    url: 'https://leetcode.com/problems/jump-game-ii/',
    whySimilar: 'Asks for the minimum number of moves — analogous to minimum currency notes.',
    hints: [
      'Think in BFS layers without a queue: track currentEnd and farthest within the current jump.',
      'Increment jump count only when your loop reaches currentEnd, then extend currentEnd = farthest.',
    ],
    targetComplexity: 'O(n) time · O(1) space',
  },
  {
    id: 'lc-135',
    title: 'Candy',
    platform: 'LeetCode',
    difficulty: 'Hard',
    pattern: 'Two-Pass Greedy',
    url: 'https://leetcode.com/problems/candy/',
    whySimilar: 'Minimizes total units distributed while satisfying strict local ordering constraints.',
    hints: [
      'Satisfy left-neighbor constraints in one left-to-right sweep starting every child with 1.',
      'Then sweep right-to-left using max(current, rightNeighbor + 1) so earlier guarantees are never broken.',
    ],
    targetComplexity: 'O(n) time · O(n) space',
  },
  {
    id: 'lc-435',
    title: 'Non-overlapping Intervals',
    platform: 'LeetCode',
    difficulty: 'Medium',
    pattern: 'Interval Scheduling',
    url: 'https://leetcode.com/problems/non-overlapping-intervals/',
    whySimilar: 'Classic exchange-argument greedy problem picking earliest finish time first.',
    hints: [
      'Sort intervals by end time ascending, not start time.',
      'Whenever the next interval overlaps the previously kept end time, drop it to maximize room for later intervals.',
    ],
    targetComplexity: 'O(n log n) time · O(1) extra space',
  },
  {
    id: 'lc-2139',
    title: 'Minimum Moves to Reach Target Score',
    platform: 'LeetCode',
    difficulty: 'Medium',
    pattern: 'Reverse Greedy',
    url: 'https://leetcode.com/problems/minimum-moves-to-reach-target-score/',
    whySimilar: 'Reduces a target number as quickly as possible using largest operations first.',
    hints: [
      'Work backward from target down to 1 instead of forward from 1.',
      'When maxDoubles > 0 and target is even, halve immediately; once maxDoubles hits 0, subtract remaining distance in O(1).',
    ],
    targetComplexity: 'O(min(log target, maxDoubles)) time · O(1) space',
  },
  {
    id: 'lc-1710',
    title: 'Maximum Units on a Truck',
    platform: 'LeetCode',
    difficulty: 'Easy',
    pattern: 'Fractional Value Greedy',
    url: 'https://leetcode.com/problems/maximum-units-on-a-truck/',
    whySimilar: 'Takes as many highest-value boxes as fit before moving to the next smaller unit.',
    hints: [
      'Sort box types by units per box in descending order.',
      'At each step, load min(availableBoxes, remainingTruckCapacity) and reduce capacity.',
    ],
    targetComplexity: 'O(n log n) time · O(1) extra space',
  },
  {
    id: 'lc-2224',
    title: 'Minimum Number of Operations to Convert Time',
    platform: 'LeetCode',
    difficulty: 'Easy',
    pattern: 'Canonical Denomination',
    url: 'https://leetcode.com/problems/minimum-number-of-operations-to-convert-time/',
    whySimilar: 'Exact twin of the ATM problem using fixed increments [60, 15, 5, 1] minutes.',
    hints: [
      'Convert both HH:MM strings into total minutes from midnight and compute their difference.',
      'Divide and take modulo across [60, 15, 5, 1] in descending order.',
    ],
    targetComplexity: 'O(1) time · O(1) space',
  },
  {
    id: 'hr-min-abs',
    title: 'Minimum Absolute Difference in an Array',
    platform: 'HackerRank',
    difficulty: 'Easy',
    pattern: 'Sorting Greedy',
    url: 'https://www.hackerrank.com/challenges/minimum-absolute-difference-in-an-array/problem',
    whySimilar: 'Uses ordering to reduce pairwise checks to adjacent greedy comparisons.',
    hints: [
      'Avoid the O(n²) nested loop — sort the array first.',
      'The minimum gap between any two numbers must occur between two adjacent sorted elements.',
    ],
    targetComplexity: 'O(n log n) time · O(1) extra space',
  },
  {
    id: 'hr-marcs-cakewalk',
    title: "Marc's Cakewalk",
    platform: 'HackerRank',
    difficulty: 'Easy',
    pattern: 'Exchange Argument',
    url: 'https://www.hackerrank.com/challenges/marcs-cakewalk/problem',
    whySimilar: 'Pairs largest values with smallest exponential multipliers (like picking biggest notes first).',
    hints: [
      'Sort cupcake calories in descending order.',
      'Multiply calorie[i] by 2^i so the heaviest items receive the smallest powers of 2.',
    ],
    targetComplexity: 'O(n log n) time · O(1) space',
  },
  {
    id: 'hr-luck-balance',
    title: 'Luck Balance',
    platform: 'HackerRank',
    difficulty: 'Easy',
    pattern: 'Priority Greedy',
    url: 'https://www.hackerrank.com/challenges/luck-balance/problem',
    whySimilar: 'Maximizes score by selecting the largest gains within a strict loss budget.',
    hints: [
      'Lose every unimportant contest immediately to collect all their luck points.',
      'Sort important contests descending: lose the largest k and win the remaining smaller ones.',
    ],
    targetComplexity: 'O(n log n) time · O(n) space',
  },
  {
    id: 'hr-greedy-florist',
    title: 'Greedy Florist',
    platform: 'HackerRank',
    difficulty: 'Medium',
    pattern: 'Cost Minimization',
    url: 'https://www.hackerrank.com/challenges/greedy-florist/problem',
    whySimilar: 'Assigns highest prices to lowest multiplier rounds across k buyers.',
    hints: [
      'Sort flower prices in descending order so the priciest flowers are bought first.',
      'Use floor(index / k) + 1 as the multiplier for each buyer round.',
    ],
    targetComplexity: 'O(n log n) time · O(1) extra space',
  },
  {
    id: 'hr-max-min',
    title: 'Max Min',
    platform: 'HackerRank',
    difficulty: 'Medium',
    pattern: 'Sliding Window Greedy',
    url: 'https://www.hackerrank.com/challenges/angry-children/problem',
    whySimilar: 'Selects k clustered values to minimize unfairness spread.',
    hints: [
      'Sort the input array so optimal k-subsets always form contiguous windows.',
      'Slide a window of length k and minimize arr[i + k - 1] - arr[i].',
    ],
    targetComplexity: 'O(n log n) time · O(1) extra space',
  },
  {
    id: 'gfg-min-coins',
    title: 'Minimum Number of Coins (Indian Currency)',
    platform: 'GeeksforGeeks',
    difficulty: 'Easy',
    pattern: 'Currency Greedy',
    url: 'https://www.geeksforgeeks.org/problems/-minimum-number-of-coins4426/1',
    whySimilar: 'Closest direct sibling to CashQuest using Indian denominations [2000..1].',
    hints: [
      'Iterate from the largest denomination downward using integer division to count bills quickly.',
      'Update remaining amount with modulo rather than subtracting one note at a time.',
    ],
    targetComplexity: 'O(1) time · O(1) space',
  },
  {
    id: 'gfg-activity-selection',
    title: 'Activity Selection Problem',
    platform: 'GeeksforGeeks',
    difficulty: 'Medium',
    pattern: 'Interval Scheduling',
    url: 'https://www.geeksforgeeks.org/problems/activity-selection-1587115620/1',
    whySimilar: 'Foundational textbook proof for why locally optimal greedy choices stay globally optimal.',
    hints: [
      'Pair start and finish times together and sort strictly by finish time.',
      'Pick an activity whenever its start time is greater than the finish time of the last chosen activity.',
    ],
    targetComplexity: 'O(n log n) time · O(n) space',
  },
  {
    id: 'gfg-fractional-knapsack',
    title: 'Fractional Knapsack',
    platform: 'GeeksforGeeks',
    difficulty: 'Medium',
    pattern: 'Ratio Greedy',
    url: 'https://www.geeksforgeeks.org/problems/fractional-knapsack-1587115620/1',
    whySimilar: 'Demonstrates divisible greedy choice property vs 0/1 knapsack where DP is required.',
    hints: [
      'Compute value/weight ratio as a floating-point number (avoid integer division truncation).',
      'Take whole items in descending ratio order, then take the exact remaining fraction of the boundary item.',
    ],
    targetComplexity: 'O(n log n) time · O(1) extra space',
  },
  {
    id: 'gfg-min-platforms',
    title: 'Minimum Platforms',
    platform: 'GeeksforGeeks',
    difficulty: 'Medium',
    pattern: 'Sweep-Line Greedy',
    url: 'https://www.geeksforgeeks.org/problems/minimum-platforms-1587115620/1',
    whySimilar: 'Tracks minimum hardware slots required simultaneously — just like ATM cash cassettes.',
    hints: [
      'Sort arrival times and departure times independently.',
      'Advance two pointers: increment active platforms on arrival (<= departure) and decrement on departure.',
    ],
    targetComplexity: 'O(n log n) time · O(1) extra space',
  },
  {
    id: 'gfg-job-sequencing',
    title: 'Job Sequencing Problem',
    platform: 'GeeksforGeeks',
    difficulty: 'Medium',
    pattern: 'Deadline Scheduling',
    url: 'https://www.geeksforgeeks.org/problems/job-sequencing-problem-1587115620/1',
    whySimilar: 'Schedules maximum-value items into latest available slots before their deadline.',
    hints: [
      'Sort jobs by profit in descending order.',
      'Assign each job to the latest free slot <= its deadline (optimize slot lookup with Disjoint Set Union if needed).',
    ],
    targetComplexity: 'O(n log n) with DSU · O(maxDeadline) space',
  },
];

export type InterviewCategory = 'Greedy Theory' | 'ATM System Design' | 'Coding Follow-ups' | 'Security & Reliability';

export interface InterviewQuestion {
  id: string;
  category: InterviewCategory;
  question: string;
  level: 'Core' | 'Intermediate' | 'Senior';
  keyPoints: string[];
  sampleAnswer: string;
}

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'iq-1',
    category: 'Greedy Theory',
    question: 'Why does the greedy approach guarantee the minimum number of notes for Indian currency [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]?',
    level: 'Core',
    keyPoints: [
      'Canonical coin system property',
      'Greedy-choice property & optimal substructure',
      'Exchange argument proof idea',
    ],
    sampleAnswer:
      'Indian currency forms a canonical denomination system where every combination of smaller notes that reaches a larger denomination uses at least as many notes and can be exchanged for the larger bill. Because choosing floor(amount / d) of the largest denomination never harms the optimal subproblem remainder, the greedy choice is provably optimal.',
  },
  {
    id: 'iq-2',
    category: 'Greedy Theory',
    question: 'Give a counterexample where the greedy coin-change algorithm fails, and explain what algorithm to use instead.',
    level: 'Core',
    keyPoints: [
      'Coins [1, 3, 4], target 6',
      'Greedy picks 4 + 1 + 1 (3 coins)',
      'DP / BFS picks 3 + 3 (2 coins)',
    ],
    sampleAnswer:
      'With denominations [1, 3, 4] and amount 6, greedy picks 4 first leaving 2 (1 + 1), producing 3 coins. The optimal answer is 3 + 3 (2 coins). For arbitrary non-canonical coin systems, use bottom-up Dynamic Programming with state dp[x] = 1 + min(dp[x - coin]) in O(amount × k) time.',
  },
  {
    id: 'iq-3',
    category: 'Greedy Theory',
    question: 'Why is modulo (`%`) and integer division (`/`) preferred over a `while (amount >= denom)` subtraction loop?',
    level: 'Core',
    keyPoints: [
      'O(1) per denomination instead of O(amount)',
      'Prevents slow loops when amount is 10^6 or 10^9',
      'Constant 10 iterations total',
    ],
    sampleAnswer:
      'If amount = 10^9 and denomination = 1, subtracting one at a time executes up to 10^9 iterations. Using count = amount / denom and amount %= denom jumps directly to the remainder in O(1), guaranteeing exactly 10 iterations regardless of input magnitude.',
  },
  {
    id: 'iq-4',
    category: 'ATM System Design',
    question: 'How would you handle LIMITED note counts inside each ATM cassette (e.g., only 3 notes of ₹500 left)?',
    level: 'Intermediate',
    keyPoints: [
      'Cap take = min(amount / d, inventory[d])',
      'Bounded DP when greedy fails under finite supply',
      'Graceful fallback message if exact sum impossible',
    ],
    sampleAnswer:
      'Start by capping each denomination at min(amount / d, availableCount[d]). Crucially, finite inventory can make a canonical system behave non-canonically (e.g., no ₹20 notes left when dispensing ₹60 with ₹50 and ₹20? Wait: ₹60 with one ₹50 and three ₹20s fails greedy!). In production ATM firmware, combine fast greedy with a bounded backtracking/DP fallback for small remainders.',
  },
  {
    id: 'iq-5',
    category: 'ATM System Design',
    question: 'What happens if the power fails or network drops AFTER debiting the user account but BEFORE notes leave the dispenser?',
    level: 'Senior',
    keyPoints: [
      'Two-phase commit / Idempotency key',
      'Hardware sensor confirmation (pick/present/take)',
      'Automatic reversal job for unsettled debits',
    ],
    sampleAnswer:
      'Every withdrawal carries a unique idempotency transaction ID. The ATM first places a pending hold/debit, commands the dispenser, and only commits settlement once optical shutter sensors confirm cash exited the tray. If a sensor reports a jam or timeout before cash is taken, the ATM marks the transaction FAILED_REVERSAL and triggers an automated reconciliation refund.',
  },
  {
    id: 'iq-6',
    category: 'ATM System Design',
    question: 'Why do real ATMs commonly reject amounts like ₹2,753 even though the algorithm supports 1, 2, and 5?',
    level: 'Core',
    keyPoints: [
      'Physical cassette limit (typically 4 cassettes)',
      'High cost/jam rate of coins & small paper notes',
      'Standard ATM denominations: 500, 200, 100',
    ],
    sampleAnswer:
      'Physical cash dispensers usually hold only 4 cassettes (commonly ₹500, ₹200, ₹100, and occasionally ₹50) to minimize jam rates, replenishment overhead, and vault size. Coins are rarely loaded inside cash ATMs, so ATMs enforce multiples of 100 or 500.',
  },
  {
    id: 'iq-7',
    category: 'Coding Follow-ups',
    question: 'How would you design the ATM dispenser to also dispense a MIX of smaller notes when customers request change (e.g., never give all ₹2000 notes)?',
    level: 'Intermediate',
    keyPoints: [
      'Reserve at least one split step for smaller denominations',
      'Policy layer separated from greedy core',
      'Configurable max ratio per cassette',
    ],
    sampleAnswer:
      'Decouple policy from the greedy solver. Before running greedy, force-allocate a target chunk (say ₹500) to smaller denominations [200, 100, 50], then apply greedy to the remaining balance. This improves user experience and balances cassette depletion rates.',
  },
  {
    id: 'iq-8',
    category: 'Coding Follow-ups',
    question: 'What edge cases must be tested in the CashQuest ATM minimum-notes function?',
    level: 'Core',
    keyPoints: [
      'amount = 0 and negative values (-50)',
      'Single-note exact hits (1, 2000)',
      'Boundary upper limit (1,000,000) & non-integer strings',
    ],
    sampleAnswer:
      'Validate non-numeric strings, floats, 0, negative integers (must return "Amount should be greater than 0"), amounts above 10^6, exact powers/matches (1, 2000), and values requiring every denomination at once (2888). Also confirm integer overflow cannot happen in C/Java for large inputs.',
  },
  {
    id: 'iq-9',
    category: 'Security & Reliability',
    question: 'How do ATM card skimmers work and how does modern EMV chip technology mitigate them?',
    level: 'Intermediate',
    keyPoints: [
      'Magnetic stripe cloning stores static track data',
      'EMV chips generate dynamic one-time cryptograms',
      'Combined with pinhole camera capturing PIN',
    ],
    sampleAnswer:
      'Skimmers copy static magnetic-stripe data while a fake keypad or pinhole camera captures the PIN. EMV chips defeat classic cloning by performing cryptographic challenge-response per transaction, creating a unique one-time code that cannot be replayed.',
  },
  {
    id: 'iq-10',
    category: 'Security & Reliability',
    question: 'Why should an ATM NEVER display your full account balance or PIN digits, and why does it auto-timeout?',
    level: 'Core',
    keyPoints: [
      'Shoulder-surfing prevention',
      'Session hijacking when user walks away',
      'Masking PII & auto card-eject safeguard',
    ],
    sampleAnswer:
      'Masking PIN digits prevents shoulder surfing and hidden camera leaks. Short inactivity timeouts ensure that if a user forgets their card or walks away after collecting cash, the next person in line cannot perform an unauthorized follow-up withdrawal.',
  },
  {
    id: 'iq-11',
    category: 'Security & Reliability',
    question: 'What security practices should developers follow when handling PINs on the backend?',
    level: 'Senior',
    keyPoints: [
      'Never log or store plaintext PINs',
      'Hardware Security Module (HSM) & ANSI PIN blocks',
      'Strict rate limiting (lock after 3 wrong tries)',
    ],
    sampleAnswer:
      'PINs should be encrypted inside the ATM keypad’s tamper-resistant EPP hardware as an ISO/ANSI PIN block, routed directly to a certified HSM for verification, never decrypted in app RAM or logged, and protected by strict attempt counters (e.g., 3 strikes locks card for 24 hours).',
  },
  {
    id: 'iq-12',
    category: 'Coding Follow-ups',
    question: 'In Java/C++, what is the time and space complexity of the greedy ATM algorithm if there are K denominations?',
    level: 'Core',
    keyPoints: [
      'O(K) time -> O(1) when K = 10 fixed',
      'O(K) output buffer -> O(1) auxiliary space',
      'Independent of withdrawal amount N',
    ],
    sampleAnswer:
      'Time complexity is O(K) where K is the number of denominations. Since K = 10 is fixed for the ATM problem, runtime is strictly O(1). Space complexity is also O(1) auxiliary space (storing at most K breakdown rows).',
  },
];

export interface McqQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface MockTest {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  durationMin: number;
  questions: McqQuestion[];
}

export const MOCK_TESTS: MockTest[] = [
  {
    id: 'mock-1',
    number: 1,
    title: 'Greedy Foundations & Currency Math',
    subtitle: 'Core logic, denomination breakdowns, and division/modulo fundamentals.',
    durationMin: 10,
    questions: [
      {
        id: 'm1-q1',
        prompt: 'What is the minimum number of notes required for amount 2753 using [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]?',
        options: ['5 notes', '6 notes', '7 notes', '8 notes'],
        correctIndex: 1,
        explanation: '2000(1) + 500(1) + 200(1) + 50(1) + 2(1) + 1(1) = 2753 using 6 notes.',
      },
      {
        id: 'm1-q2',
        prompt: 'Which greedy breakdown produces amount 49?',
        options: ['20:2, 5:1, 2:2', '20:2, 5:1, 1:4', '20:1, 10:2, 5:1, 2:2', '20:2, 9:1'],
        correctIndex: 0,
        explanation: '40 + 5 + 4 = 49 using 5 notes, which is minimal.',
      },
      {
        id: 'm1-q3',
        prompt: 'Which operation computes how many notes of denomination d fit into remaining amount?',
        options: ['amount % d', 'floor(amount / d)', 'amount - d', 'amount * d'],
        correctIndex: 1,
        explanation: 'Integer division floor(amount / d) gives the exact count of denomination d.',
      },
      {
        id: 'm1-q4',
        prompt: 'After taking count = floor(amount / d) notes, how should amount be updated?',
        options: ['amount = amount / d', 'amount = d % amount', 'amount = amount % d', 'amount = amount - d'],
        correctIndex: 2,
        explanation: 'Modulo (amount % d) gives the exact leftover balance in O(1) time.',
      },
      {
        id: 'm1-q5',
        prompt: 'How many notes are needed for amount 1,000,000?',
        options: ['50 notes', '200 notes', '500 notes', '1000 notes'],
        correctIndex: 2,
        explanation: '1,000,000 / 2,000 = 500 notes of 2000.',
      },
      {
        id: 'm1-q6',
        prompt: 'In what order MUST denominations be processed for the greedy ATM algorithm?',
        options: ['Ascending', 'Descending', 'Random', 'Alphabetical'],
        correctIndex: 1,
        explanation: 'Processing descending ensures the largest possible denomination is always selected first.',
      },
      {
        id: 'm1-q7',
        prompt: 'What is the output when input amount is 0?',
        options: ['0 : 0', '0', 'Amount should be greater than 0', 'Invalid denomination'],
        correctIndex: 2,
        explanation: 'Input validation rejects amount <= 0 with "Amount should be greater than 0".',
      },
      {
        id: 'm1-q8',
        prompt: 'Which amount requires exactly one note of EVERY denomination in [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]?',
        options: ['2777', '2888', '2999', '3888'],
        correctIndex: 1,
        explanation: '2000+500+200+100+50+20+10+5+2+1 = 2888 (10 notes).',
      },
      {
        id: 'm1-q9',
        prompt: 'For amount 380, which note is NOT used?',
        options: ['200', '100', '50', '2000'],
        correctIndex: 3,
        explanation: '380 = 200(1) + 100(1) + 50(1) + 20(1) + 10(1). No 2000 note fits.',
      },
      {
        id: 'm1-q10',
        prompt: 'Minimum notes required to make amount 99?',
        options: ['4 notes', '5 notes', '6 notes', '7 notes'],
        correctIndex: 2,
        explanation: '50(1) + 20(2) + 5(1) + 2(2) = 99 using 6 notes.',
      },
    ],
  },
  {
    id: 'mock-2',
    number: 2,
    title: 'Greedy vs Dynamic Programming',
    subtitle: 'Canonical coin systems, counterexamples, and exchange arguments.',
    durationMin: 12,
    questions: [
      {
        id: 'm2-q1',
        prompt: 'For coins [1, 3, 4] and target 6, what does Greedy pick vs the TRUE optimal?',
        options: [
          'Greedy: 2 coins, Optimal: 2 coins',
          'Greedy: 3 coins (4+1+1), Optimal: 2 coins (3+3)',
          'Greedy: 4 coins, Optimal: 3 coins',
          'Greedy fails to terminate',
        ],
        correctIndex: 1,
        explanation: 'Non-canonical systems break greedy optimality: 4+1+1 uses 3 coins while 3+3 uses only 2.',
      },
      {
        id: 'm2-q2',
        prompt: 'Which algorithm guarantees minimum coins for ANY arbitrary denomination set?',
        options: ['Binary Search', 'Dynamic Programming', 'QuickSort', 'Sliding Window'],
        correctIndex: 1,
        explanation: 'Bottom-up DP evaluates all reachable subproblems to guarantee the global minimum.',
      },
      {
        id: 'm2-q3',
        prompt: 'What property makes Indian denominations [2000..1] safe for greedy?',
        options: ['Prime-numbered coins', 'Canonical coin system property', 'Sorted input order only', 'Fixed array length'],
        correctIndex: 1,
        explanation: 'Canonical systems guarantee the locally optimal largest choice stays globally optimal.',
      },
      {
        id: 'm2-q4',
        prompt: 'For coins [1, 5, 6, 9] and amount 11, what is the minimum number of coins?',
        options: ['2 coins (5+6)', '3 coins (9+1+1)', '4 coins', '1 coin'],
        correctIndex: 0,
        explanation: '5 + 6 = 11 uses only 2 coins, beating greedy’s 9 + 1 + 1 (3 coins).',
      },
      {
        id: 'm2-q5',
        prompt: 'In LeetCode Activity Selection (Non-overlapping Intervals), you should sort by:',
        options: ['Start time ascending', 'End time ascending', 'Duration descending', 'Input index'],
        correctIndex: 1,
        explanation: 'Finishing earliest leaves maximum remaining timeline for future non-overlapping activities.',
      },
      {
        id: 'm2-q6',
        prompt: 'In Fractional Knapsack, greedy sorts items by:',
        options: ['Weight ascending', 'Value descending', 'Value / Weight ratio descending', 'Weight descending'],
        correctIndex: 2,
        explanation: 'Highest value per unit weight maximizes total profit when items are divisible.',
      },
      {
        id: 'm2-q7',
        prompt: 'Why does greedy FAIL on 0/1 Knapsack?',
        options: [
          'Values can be negative',
          'Items cannot be split, leaving wasted capacity',
          'Sorting takes too long',
          'Only works on graphs',
        ],
        correctIndex: 1,
        explanation: 'Taking the highest-ratio item may leave awkward unused capacity where two medium items yield more value.',
      },
      {
        id: 'm2-q8',
        prompt: 'Which proof technique most commonly proves a greedy algorithm optimal?',
        options: ['Pigeonhole Principle', 'Exchange Argument', 'Master Theorem', 'Bayes Theorem'],
        correctIndex: 1,
        explanation: 'An exchange argument transforms any optimal solution into the greedy solution without worsening it.',
      },
      {
        id: 'm2-q9',
        prompt: 'In LeetCode Lemonade Change, why spend a $10+$5 instead of three $5 bills for $15 change?',
        options: [
          '$10 bills weigh more',
          '$5 bills are strictly more versatile for future $10 customers',
          'To keep cash drawers heavier',
          'Both choices are identical',
        ],
        correctIndex: 1,
        explanation: 'A $10 bill can only serve $20 customers, while $5 bills serve both $10 and $20 customers.',
      },
      {
        id: 'm2-q10',
        prompt: 'In DP Coin Change, what is the base case?',
        options: ['dp[0] = 0', 'dp[0] = 1', 'dp[0] = -1', 'dp[amount] = 0'],
        correctIndex: 0,
        explanation: 'Zero coins are required to make an amount of 0.',
      },
    ],
  },
  {
    id: 'mock-3',
    number: 3,
    title: 'Edge Cases, Constraints & Complexity',
    subtitle: 'Big-O analysis, boundary values, validation, and integer safety.',
    durationMin: 10,
    questions: [
      {
        id: 'm3-q1',
        prompt: 'What is the time complexity of the ATM greedy algorithm with K = 10 fixed denominations?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        correctIndex: 0,
        explanation: 'It performs exactly K = 10 division/modulo operations independent of amount n.',
      },
      {
        id: 'm3-q2',
        prompt: 'What is the auxiliary space complexity of the ATM greedy solution?',
        options: ['O(n)', 'O(n log n)', 'O(1)', 'O(n²)'],
        correctIndex: 2,
        explanation: 'Only a fixed list of 10 denominations and a couple of scalar variables are stored.',
      },
      {
        id: 'm3-q3',
        prompt: 'What should happen if input is -500?',
        options: ['Treat as +500', 'Print "Amount should be greater than 0"', 'Print 0 notes', 'Crash with exception'],
        correctIndex: 1,
        explanation: 'Negative withdrawal amounts violate the constraint amount >= 1.',
      },
      {
        id: 'm3-q4',
        prompt: 'In C/Java, which data type comfortably holds amount up to 1,000,000?',
        options: ['byte (8-bit)', 'short (16-bit)', 'int (32-bit)', 'boolean'],
        correctIndex: 2,
        explanation: '32-bit signed int holds up to ~2.14 × 10^9, far exceeding 10^6.',
      },
      {
        id: 'm3-q5',
        prompt: 'Which input tests the smallest valid positive withdrawal?',
        options: ['0', '1', '2', '100'],
        correctIndex: 1,
        explanation: '1 is the lower boundary of 1 <= amount <= 10^6.',
      },
      {
        id: 'm3-q6',
        prompt: 'Why is printing only denominations with count > 0 important?',
        options: [
          'Avoids clutter and matches exact output format',
          'Saves CPU clock cycles exponentially',
          'Prevents stack overflow',
          'Required by Java compiler',
        ],
        correctIndex: 0,
        explanation: 'The specification requires listing only denominations actually used in descending order.',
      },
      {
        id: 'm3-q7',
        prompt: 'In JavaScript/Python, how do you avoid floating-point results when computing note counts?',
        options: ['Math.floor(amount / d) or amount // d', 'amount / d', 'amount.toFixed(0)', 'parseFloat(amount)'],
        correctIndex: 0,
        explanation: 'JS `/` returns floats and Python `/` returns floats; use Math.floor() or `//` for exact integers.',
      },
      {
        id: 'm3-q8',
        prompt: 'For amount = 2000, what is the exact total line printed at the end?',
        options: ['2000 : 1', '1', '2', '0'],
        correctIndex: 1,
        explanation: 'Output prints "2000 : 1" followed by "1" on the next line for total notes.',
      },
      {
        id: 'm3-q9',
        prompt: 'If a programmer used `while (amount >= d) { amount -= d; count++; }` for amount = 10^9 and d = 1, how many iterations run?',
        options: ['10', '30', '10^6', '10^9 (very slow)'],
        correctIndex: 3,
        explanation: 'Repeated subtraction scales linearly with amount instead of O(1) division.',
      },
      {
        id: 'm3-q10',
        prompt: 'Which line in Java safely reads an integer amount with leading/trailing spaces?',
        options: ['Integer.parseInt(br.readLine().trim())', 'br.read()', 'System.in.read()', 'String.valueOf(br)'],
        correctIndex: 0,
        explanation: 'Trimming removes accidental whitespace/newlines before Integer.parseInt parses the integer.',
      },
    ],
  },
  {
    id: 'mock-4',
    number: 4,
    title: 'ATM System Architecture & Reliability',
    subtitle: 'Cassettes, transactions, idempotency, failure recovery, and hardware.',
    durationMin: 12,
    questions: [
      {
        id: 'm4-q1',
        prompt: 'What prevents double-dispensing or double-debiting if a network retry hits the ATM server?',
        options: ['Bigger font size', 'Idempotency transaction key', 'Disabling encryption', 'Client-side sleep timer'],
        correctIndex: 1,
        explanation: 'An idempotency key ensures duplicate retry requests return the original result instead of debiting twice.',
      },
      {
        id: 'm4-q2',
        prompt: 'What component stores physical currency stacks inside an ATM?',
        options: ['Cash cassette', 'Thermal roll', 'Card reader bezel', 'Speaker horn'],
        correctIndex: 0,
        explanation: 'Lockable, sensor-tracked cash cassettes hold each denomination inside the ATM safe.',
      },
      {
        id: 'm4-q3',
        prompt: 'If the ATM debits your account but jams BEFORE presenting cash, what should happen?',
        options: [
          'Keep the debit permanently',
          'Log a FAILED_REVERSAL event and trigger auto-refund',
          'Reboot without logging',
          'Ask user to insert another card',
        ],
        correctIndex: 1,
        explanation: 'Optical sensors detect unpresented cash and flag an automated reconciliation reversal.',
      },
      {
        id: 'm4-q4',
        prompt: 'What specialized hardware verifies encrypted ATM PIN blocks at the bank?',
        options: ['GPU cluster', 'HSM (Hardware Security Module)', 'Thermal printer', 'DNS server'],
        correctIndex: 1,
        explanation: 'Certified HSMs securely validate encrypted PIN blocks without exposing plaintext PINs in app memory.',
      },
      {
        id: 'm4-q5',
        prompt: 'Why do most real ATMs limit cash withdrawals to multiples of 100 or 500?',
        options: [
          'Math cannot handle 1-rupee notes',
          'Finite cassette slots & lower jam rates',
          'Networks only transmit multiples of 100',
          'Screen cannot display digits 1–9',
        ],
        correctIndex: 1,
        explanation: 'Most ATMs contain only 4 cassettes and exclude low-value bills/coins to keep dispensing reliable.',
      },
      {
        id: 'm4-q6',
        prompt: 'When does a modern ATM usually eject the card relative to cash?',
        options: [
          'Never ejects',
          'Ejects card BEFORE dispensing cash (or prompts immediately)',
          'After 30 minutes',
          'Only after pressing Print twice',
        ],
        correctIndex: 1,
        explanation: 'Returning the card before cash drastically lowers forgotten-card incidents because users stay focused on collecting money.',
      },
      {
        id: 'm4-q7',
        prompt: 'What is the purpose of the ATM journal / audit log?',
        options: [
          'Displaying ads',
          'Reconciling cash dispensed vs bank ledger records',
          'Playing background music',
          'Storing plaintext PINs',
        ],
        correctIndex: 1,
        explanation: 'An append-only audit log reconciles every physical cassette pick with the electronic banking ledger.',
      },
      {
        id: 'm4-q8',
        prompt: 'What happens if a user leaves dispensed cash uncollected in the tray past the timeout?',
        options: [
          'Cash drops onto the floor',
          'ATM retracts notes into a reject/retract bin and logs event',
          'ATM deletes transaction silently',
          'Gives cash to next card',
        ],
        correctIndex: 1,
        explanation: 'Retract bins pull abandoned notes safely back inside the vault to prevent theft and aid reconciliation.',
      },
      {
        id: 'm4-q9',
        prompt: 'In an ATM with limited inventory per note, greedy fails? Why?',
        options: [
          'Limited supply can break the canonical exchange property',
          'Modulo stops working',
          'Sorting reverses',
          'Arrays cannot hold counts',
        ],
        correctIndex: 0,
        explanation: 'Depleted cassettes leave gaps in denominations, requiring bounded DP/backtracking fallback for edge cases.',
      },
      {
        id: 'm4-q10',
        prompt: 'Why should an ATM screen automatically time out after ~30 seconds of inactivity?',
        options: [
          'To save paper',
          'To prevent unauthorized use of an abandoned session',
          'To clear the database',
          'To slow down customers',
        ],
        correctIndex: 1,
        explanation: 'Auto-timeout closes sessions if someone walks away, protecting account funds from the next visitor.',
      },
    ],
  },
  {
    id: 'mock-5',
    number: 5,
    title: 'Financial Security & Digital Awareness',
    subtitle: 'Skimmers, OTP/UPI safety, phishing red flags, and fraud reporting.',
    durationMin: 10,
    questions: [
      {
        id: 'm5-q1',
        prompt: 'What should you ALWAYS do before inserting your card into an unfamiliar ATM?',
        options: [
          'Tap the card slot gently to check for loose skimmer attachments',
          'Write your PIN on the receipt',
          'Ask a stranger to hold your wallet',
          'Disable SMS alerts',
        ],
        correctIndex: 0,
        explanation: 'Loose, bulky, or mismatched card bezels can indicate glued-on skimming devices.',
      },
      {
        id: 'm5-q2',
        prompt: 'Why should you cover the ATM keypad with your free hand while typing your PIN?',
        options: [
          'Keeps keys warm',
          'Blocks overhead pinhole cameras and shoulder surfers',
          'Improves touchscreen sensitivity',
          'Speeds up bank approval',
        ],
        correctIndex: 1,
        explanation: 'Even if a hidden camera or bystander is nearby, shielding the keypad prevents PIN capture.',
      },
      {
        id: 'm5-q3',
        prompt: 'A caller claims to be from your bank and asks for your 6-digit OTP to "reverse a failed ATM debit." What do you do?',
        options: [
          'Share OTP immediately',
          'Read only the first 3 digits',
          'Hang up immediately — banks NEVER ask for OTP or PIN',
          'Forward the SMS to them',
        ],
        correctIndex: 2,
        explanation: 'No legitimate bank staff will ever ask for your OTP, CVV, PIN, or UPI PIN.',
      },
      {
        id: 'm5-q4',
        prompt: 'In India, what is the national cybercrime emergency helpline number to immediately report financial fraud?',
        options: ['100 only', '1930', '108', '198'],
        correctIndex: 1,
        explanation: 'Call 1930 (or visit cybercrime.gov.in) immediately during the golden hour to freeze stolen funds.',
      },
      {
        id: 'm5-q5',
        prompt: 'When someone scans a UPI QR code and enters their UPI PIN, what happens?',
        options: [
          'They RECEIVE money',
          'They SEND (debit) money from their account',
          'Nothing happens',
          'Card limit increases',
        ],
        correctIndex: 1,
        explanation: 'Entering a UPI PIN is ONLY ever required to authorize money leaving your account — never to receive refunds or prizes.',
      },
      {
        id: 'm5-q6',
        prompt: 'A stranger offers to "help" when your card gets stuck inside the ATM. What is the safest response?',
        options: [
          'Tell them your PIN so they can retry',
          'Walk away and let them fix it',
          'Decline help, cancel/stay at the machine, and call your bank’s official number directly',
          'Search Google Maps comments for a helpline number',
        ],
        correctIndex: 2,
        explanation: 'Card-trapping scammers often pose as helpful bystanders to steal your PIN and swap your card.',
      },
      {
        id: 'm5-q7',
        prompt: 'Why is tapping a number found inside a fake SMS or unverified search ad risky?',
        options: [
          'It costs more battery',
          'Scammers run fake "customer care" call centers asking for remote-access apps',
          'It slows down 5G',
          'Bank apps delete themselves',
        ],
        correctIndex: 1,
        explanation: 'Always dial customer care numbers printed directly on the back of your card or inside the official bank app.',
      },
      {
        id: 'm5-q8',
        prompt: 'What is the safest thing to do with your printed ATM receipt?',
        options: [
          'Toss it intact into the lobby trash',
          'Keep it or shred/tear up account details before discarding',
          'Post a photo on social media',
          'Hand it to the next person',
        ],
        correctIndex: 1,
        explanation: 'Receipts expose transaction info, remaining balance, and partial card numbers useful for social engineering.',
      },
      {
        id: 'm5-q9',
        prompt: 'What should you do if you accidentally install an unknown APK or screen-sharing app during a scam call?',
        options: [
          'Keep typing passwords',
          'Disconnect internet immediately, remove the app, alert your bank to freeze cards/UPI, and call 1930',
          'Restart once and ignore',
          'Send a small test payment',
        ],
        correctIndex: 1,
        explanation: 'Cutting network access stops live screen capture and remote control before attackers drain funds.',
      },
      {
        id: 'm5-q10',
        prompt: 'Which debit/credit card setting drastically limits damage if card details leak online?',
        options: [
          'Disable international & unused online channels, and set low daily withdrawal limits',
          'Use the same 4-digit PIN everywhere',
          'Share photos of card back side',
          'Turn off SMS & email alerts',
        ],
        correctIndex: 0,
        explanation: 'Zero-trust card controls (low limits, off by default for international/tap-to-pay) minimize blast radius.',
      },
    ],
  },
];

export interface SecurityChecklistItem {
  id: string;
  stage: 'Before' | 'During' | 'After' | 'Digital';
  title: string;
  detail: string;
}

export const SECURITY_CHECKLIST: SecurityChecklistItem[] = [
  {
    id: 'sc-1',
    stage: 'Before',
    title: 'Inspect the card slot & keypad',
    detail: 'Gently check if the card bezel feels loose, bulky, or misaligned — signs of skimmers or glue traps.',
  },
  {
    id: 'sc-2',
    stage: 'Before',
    title: 'Scan for pinhole cameras',
    detail: 'Look along the top canopy, mirror edge, and brochure rack for tiny unexplained holes aimed at the keypad.',
  },
  {
    id: 'sc-3',
    stage: 'During',
    title: 'Shield the keypad while entering PIN',
    detail: 'Always cover the keypad completely with your free hand, even when alone in a closed booth.',
  },
  {
    id: 'sc-4',
    stage: 'During',
    title: 'Refuse stranger assistance',
    detail: 'Never accept help or enter your PIN while someone stands inside your personal space.',
  },
  {
    id: 'sc-5',
    stage: 'After',
    title: 'Confirm card, cash & welcome screen',
    detail: 'Count cash discreetly, collect your card, and wait until the ATM returns to the idle Welcome screen.',
  },
  {
    id: 'sc-6',
    stage: 'After',
    title: 'Protect or shred printed receipts',
    detail: 'Avoid dropping intact receipts in the ATM bin; opt for SMS/email receipts when available.',
  },
  {
    id: 'sc-7',
    stage: 'Digital',
    title: 'Never share OTP, CVV, or UPI PIN',
    detail: 'Bank employees, police, and apps will never call asking for OTP or ask you to scan a QR to receive money.',
  },
  {
    id: 'sc-8',
    stage: 'Digital',
    title: 'Set smart card limits & alerts',
    detail: 'Enable instant SMS/email alerts, switch off unused international usage, and keep daily ATM limits conservative.',
  },
];

export interface ScamScenario {
  id: string;
  channel: 'SMS' | 'ATM Booth' | 'UPI Call' | 'Email';
  prompt: string;
  isScam: boolean;
  explanation: string;
}

export const SCAM_SCENARIOS: ScamScenario[] = [
  {
    id: 'ss-1',
    channel: 'SMS',
    prompt: '"URGENT: Your ATM card is blocked today. Click bit.ly/kyc-fast99 within 2 hours and verify PIN to reactivate."',
    isScam: true,
    explanation: 'Red flags: urgent threat, shortened suspicious URL, and asking to verify a PIN via link.',
  },
  {
    id: 'ss-2',
    channel: 'UPI Call',
    prompt: '"I accidentally sent ₹5,000 extra! Scan this QR code and enter your UPI PIN to receive your refund right now."',
    isScam: true,
    explanation: 'Classic QR scam: entering your UPI PIN ALWAYS sends money OUT of your account, never receives money.',
  },
  {
    id: 'ss-3',
    channel: 'ATM Booth',
    prompt: 'A well-lit bank-attached ATM displays the official welcome screen, firm flush card reader, no extra overlays, and locks the booth door from inside.',
    isScam: false,
    explanation: 'Looks physically intact and safe — still cover the keypad when entering your PIN and wait for reset after finishing.',
  },
  {
    id: 'ss-4',
    channel: 'Email',
    prompt: 'Official alert from your bank’s verified domain stating: "₹2,000 withdrawn at ATM #4821. If this was not you, call the number printed on the back of your card."',
    isScam: false,
    explanation: 'Safe informational alert: contains no shady links, creates no panic deadline, and points to the back of your physical card.',
  },
];
