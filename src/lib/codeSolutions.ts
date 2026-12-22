export type CodeLanguage = 'c' | 'cpp' | 'java' | 'python';

export interface LanguageSolution {
  id: CodeLanguage;
  label: string;
  fileName: string;
  complexity: string;
  code: string;
}

export interface TestCaseDefinition {
  id: string;
  label: string;
  category: 'sample' | 'boundary' | 'stress' | 'validation';
  input: number;
  expectedOutput: string;
  explanation: string;
}

export const PROBLEM_STATEMENT = {
  title: 'Minimum Currency Notes ATM Dispenser',
  difficulty: 'Easy · Greedy Algorithm',
  denominations: [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1],
  summary:
    "You're building logic for an ATM machine that dispenses cash. The machine must return the minimum number of currency notes needed to match a withdrawal amount using the available denominations, assuming unlimited notes of each type.",
  inputFormat: 'A single integer amount (1 ≤ amount ≤ 10⁶).',
  constraints: '1 ≤ amount ≤ 1,000,000 (invalid inputs ≤ 0 print "Amount should be greater than 0").',
  outputFormat:
    'Print the denominations used in descending order, one per line as "Denomination : Count". Print the total number of notes used on the final line.',
  timeComplexity: 'O(1) — exactly 10 denomination iterations regardless of amount size.',
  spaceComplexity: 'O(1) auxiliary space.',
  samples: [
    {
      index: 0,
      input: '2753',
      output: '2000 : 1\n500 : 1\n200 : 1\n50 : 1\n2 : 1\n1 : 1\n6',
      explanation:
        'One 2000 note + one 500 note + one 200 note + one 50 note + one 2 note + one 1 note = 2753 using 6 notes.',
    },
    {
      index: 1,
      input: '49',
      output: '20 : 2\n5 : 1\n2 : 2\n5',
      explanation: '2 notes of 20 (40) + 1 note of 5 (5) + 2 notes of 2 (4) = 49 using 5 notes.',
    },
    {
      index: 2,
      input: '0',
      output: 'Amount should be greater than 0',
      explanation: 'Non-positive withdrawal amounts are rejected by input validation.',
    },
  ],
};

export const LANGUAGE_SOLUTIONS: LanguageSolution[] = [
  {
    id: 'c',
    label: 'C',
    fileName: 'solution.c',
    complexity: 'O(1) Time · O(1) Space',
    code: `#include <stdio.h>

int main(void) {
    int amount;
    if (scanf("%d", &amount) != 1) {
        printf("Amount should be greater than 0\\n");
        return 0;
    }

    // Input validation
    if (amount <= 0) {
        printf("Amount should be greater than 0\\n");
        return 0;
    }

    int denominations[] = {
        2000, 500, 200, 100, 50,
        20, 10, 5, 2, 1
    };
    int size = (int)(sizeof(denominations) / sizeof(denominations[0]));
    int totalNotes = 0;

    for (int i = 0; i < size; i++) {
        int count = amount / denominations[i];
        if (count > 0) {
            printf("%d : %d\\n", denominations[i], count);
            totalNotes += count;
            amount %= denominations[i];
        }
    }

    printf("%d\\n", totalNotes);
    return 0;
}`,
  },
  {
    id: 'cpp',
    label: 'C++',
    fileName: 'solution.cpp',
    complexity: 'O(1) Time · O(1) Space',
    code: `#include <iostream>
#include <array>

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    long long amount;
    if (!(std::cin >> amount) || amount <= 0) {
        std::cout << "Amount should be greater than 0\\n";
        return 0;
    }

    constexpr std::array<int, 10> denominations = {
        2000, 500, 200, 100, 50,
        20, 10, 5, 2, 1
    };

    long long totalNotes = 0;

    for (int denom : denominations) {
        long long count = amount / denom;
        if (count > 0) {
            std::cout << denom << " : " << count << "\\n";
            totalNotes += count;
            amount %= denom;
        }
    }

    std::cout << totalNotes << "\\n";
    return 0;
}`,
  },
  {
    id: 'java',
    label: 'Java',
    fileName: 'Solution.java',
    complexity: 'O(1) Time · O(1) Space',
    code: `import java.io.*;
import java.util.*;

public class Solution {

    public static void main(String[] args) throws IOException {

        BufferedReader br = new BufferedReader(
                new InputStreamReader(System.in)
        );

        int amount = Integer.parseInt(br.readLine().trim());

        // Input validation
        if (amount <= 0) {
            System.out.println("Amount should be greater than 0");
            return;
        }

        int[] denominations = {
            2000, 500, 200, 100, 50,
            20, 10, 5, 2, 1
        };

        int totalNotes = 0;
        StringBuilder output = new StringBuilder();

        for (int denomination : denominations) {

            int count = amount / denomination;

            if (count > 0) {

                output.append(denomination)
                      .append(" : ")
                      .append(count)
                      .append("\\n");

                totalNotes += count;
                amount %= denomination;
            }
        }

        output.append(totalNotes);
        System.out.println(output);
    }
}`,
  },
  {
    id: 'python',
    label: 'Python',
    fileName: 'solution.py',
    complexity: 'O(1) Time · O(1) Space',
    code: `import sys

def dispense_minimum_notes(amount: int) -> str:
    if amount <= 0:
        return "Amount should be greater than 0"

    denominations = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]
    total_notes = 0
    lines = []

    for denom in denominations:
        count = amount // denom
        if count > 0:
            lines.append(f"{denom} : {count}")
            total_notes += count
            amount %= denom

    lines.append(str(total_notes))
    return "\\n".join(lines)

def main() -> None:
    raw = sys.stdin.read().strip()
    if not raw:
        print("Amount should be greater than 0")
        return

    amount = int(raw)
    print(dispense_minimum_notes(amount))

if __name__ == "__main__":
    main()`,
  },
];

export const TEST_CASES: TestCaseDefinition[] = [
  {
    id: 'sample-0',
    label: 'Sample Case 0',
    category: 'sample',
    input: 2753,
    expectedOutput: '2000 : 1\n500 : 1\n200 : 1\n50 : 1\n2 : 1\n1 : 1\n6',
    explanation: 'Standard mixed withdrawal across 6 distinct denominations.',
  },
  {
    id: 'sample-1',
    label: 'Sample Case 1',
    category: 'sample',
    input: 49,
    expectedOutput: '20 : 2\n5 : 1\n2 : 2\n5',
    explanation: 'Small value testing repeated denomination selection (20 × 2, 2 × 2).',
  },
  {
    id: 'sample-2',
    label: 'Sample Case 2',
    category: 'validation',
    input: 0,
    expectedOutput: 'Amount should be greater than 0',
    explanation: 'Zero input must return the validation error string.',
  },
  {
    id: 'neg-input',
    label: 'Negative Amount',
    category: 'validation',
    input: -250,
    expectedOutput: 'Amount should be greater than 0',
    explanation: 'Negative withdrawal must be rejected gracefully.',
  },
  {
    id: 'min-valid',
    label: 'Minimum Valid (1)',
    category: 'boundary',
    input: 1,
    expectedOutput: '1 : 1\n1',
    explanation: 'Lowest legal withdrawal amount yields a single 1-unit note.',
  },
  {
    id: 'exact-single',
    label: 'Exact Reserve Note',
    category: 'boundary',
    input: 2000,
    expectedOutput: '2000 : 1\n1',
    explanation: 'Exact match with largest denomination uses exactly 1 note.',
  },
  {
    id: 'all-notes',
    label: 'All 10 Denominations',
    category: 'stress',
    input: 2888,
    expectedOutput: '2000 : 1\n500 : 1\n200 : 1\n100 : 1\n50 : 1\n20 : 1\n10 : 1\n5 : 1\n2 : 1\n1 : 1\n10',
    explanation: 'Sum of all 10 denominations exactly once = 2888.',
  },
  {
    id: 'near-limit',
    label: 'Max Constraint (10⁶)',
    category: 'stress',
    input: 1000000,
    expectedOutput: '2000 : 500\n500',
    explanation: 'Upper constraint bound: 1,000,000 requires exactly 500 notes of 2000.',
  },
];
