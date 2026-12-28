import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import SkillBadges from "../components/SkillBadges";

const LEARNING_RESOURCE_MAP = [
  { keywords: ["leetcode", "array", "string", "linked list", "hashmap", "binary search", "tree", "bfs", "dfs", "recursion", "two-pointer", "sliding window"], platform: "LeetCode", url: "https://leetcode.com/explore/", color: "#f59e0b" },
  { keywords: ["geeksforgeeks", "gfg", "data structure", "algorithm"], platform: "GeeksforGeeks", url: "https://www.geeksforgeeks.org/data-structures/", color: "#22c55e" },
  { keywords: ["js", "javascript", "closure", "event loop", "promise", "async", "dom", "prototype"], platform: "MDN Web Docs", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript", color: "#38bdf8" },
  { keywords: ["typescript", "tsconfig", "interface", "generics", "type"], platform: "TypeScript Docs", url: "https://www.typescriptlang.org/docs/", color: "#3178c6" },
  { keywords: ["react", "useState", "useEffect", "hooks", "virtual dom"], platform: "React Docs", url: "https://react.dev/learn", color: "#61dafb" },
  { keywords: ["redux", "zustand", "state management"], platform: "Redux Docs", url: "https://redux-toolkit.js.org/", color: "#764abc" },
  { keywords: ["tailwind", "css", "flexbox", "grid", "responsive"], platform: "Tailwind CSS Docs", url: "https://tailwindcss.com/docs", color: "#38bdf8" },
  { keywords: ["next.js", "nextjs", "app router", "ssr", "ssg"], platform: "Next.js Learn", url: "https://nextjs.org/learn", color: "#ffffff" },
  { keywords: ["spring boot", "jpa", "hibernate"], platform: "Spring Guides", url: "https://spring.io/guides", color: "#6db33f" },
  { keywords: ["node", "express"], platform: "Node.js Docs", url: "https://nodejs.org/en/docs/", color: "#5fa04e" },
  { keywords: ["sql", "database", "postgres", "mysql", "join", "index", "acid", "normalization"], platform: "SQLZoo / PostgreSQL", url: "https://sqlzoo.net/", color: "#38bdf8" },
  { keywords: ["jwt", "auth", "security", "oauth", "bcrypt", "xss", "cors"], platform: "Auth0 / OWASP", url: "https://owasp.org/www-project-top-ten/", color: "#ef4444" },
  { keywords: ["redis", "cache"], platform: "Redis University", url: "https://university.redis.io/", color: "#dc382d" },
  { keywords: ["rabbitmq", "kafka", "queue", "message"], platform: "Apache Kafka Docs", url: "https://kafka.apache.org/documentation/", color: "#e0234e" },
  { keywords: ["docker", "container", "dockerfile"], platform: "Docker Docs", url: "https://docs.docker.com/get-started/", color: "#2496ed" },
  { keywords: ["aws", "ec2", "s3", "lambda", "cloud"], platform: "AWS Skill Builder", url: "https://explore.skillbuilder.aws/", color: "#ff9900" },
  { keywords: ["system design", "hld", "lld", "sharding", "load balancing"], platform: "System Design Primer", url: "https://github.com/donnemartin/system-design-primer", color: "#a855f7" },
  { keywords: ["mock", "pramp", "interviewing.io", "star method"], platform: "Pramp Mock Prep", url: "https://www.pramp.com/", color: "#22c55e" },
  { keywords: ["pandas", "numpy", "scikit", "eda", "statistics"], platform: "Kaggle Learn", url: "https://www.kaggle.com/learn", color: "#20beff" },
  { keywords: ["pytorch", "tensorflow", "neural", "deep learning", "nlp", "bert", "hugging face"], platform: "Hugging Face Course", url: "https://huggingface.co/learn", color: "#ffb000" },
  { keywords: ["freecodecamp", "codewars"], platform: "freeCodeCamp", url: "https://www.freecodecamp.org/", color: "#38bdf8" },
  { keywords: ["coursera", "udemy"], platform: "Coursera / Udemy", url: "https://www.coursera.org/", color: "#0056d2" }
];

function getTaskResource(taskText) {
  if (!taskText) return { platform: "GeeksforGeeks", url: "https://www.geeksforgeeks.org/", color: "#38bdf8" };
  const lower = taskText.toLowerCase();
  for (const item of LEARNING_RESOURCE_MAP) {
    if (item.keywords.some(kw => lower.includes(kw))) {
      return item;
    }
  }
  return { platform: "GeeksforGeeks", url: "https://www.geeksforgeeks.org/", color: "#38bdf8" };
}

const TOPIC_EXERCISES_MAP = [
  {
    keywords: ["array", "hashmap", "linked list", "stack", "queue", "data structure"],
    topic: "Data Structures & HashMaps",
    exampleTitle: "Reference Example: Student Marks Lookup",
    exampleProblem: "Store student names and scores in a HashMap / Dictionary, then query the score for 'Revanth' in O(1) time.",
    exampleCode: {
      java: `// Java Solution
Map<String, Integer> userScores = new HashMap<>();
userScores.put("Revanth", 95);
userScores.put("Pranav", 98);
int score = userScores.get("Revanth");
System.out.println("Revanth's Score: " + score);`,
      python: `# Python Solution
user_scores = {"Revanth": 95, "Pranav": 98}
score = user_scores.get("Revanth")
print(f"Revanth's Score: {score}")`,
      cpp: `// C++ Solution
#include <iostream>
#include <unordered_map>

std::unordered_map<std::string, int> userScores;
userScores["Revanth"] = 95;
userScores["Pranav"] = 98;
int score = userScores["Revanth"];
std::cout << "Revanth's Score: " << score << std::endl;`,
      c: `/* C Solution using Struct Array */
#include <stdio.h>
#include <string.h>

struct KeyValue { char key[50]; int value; };
struct KeyValue map[10];

strcpy(map[0].key, "Revanth"); map[0].value = 95;
printf("Revanth's Score: %d\n", map[0].value);`,
      js: `// JavaScript Solution
const userScores = new Map();
userScores.set("Revanth", 95);
userScores.set("Pranav", 98);
console.log("Revanth's Score:", userScores.get("Revanth"));`
    },
    newProblemTitle: "Practice Challenge: Product Inventory Tracker",
    newProblem: "Write a complete program that reads a product name from stdin, looks it up in your HashMap/Dictionary (with 'Laptop'=1200 and 'Phone'=800), and prints just the price.",
    starterCode: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        Map<String, Integer> inventory = new HashMap<>();
        // TODO: Add "Laptop" -> 1200 and "Phone" -> 800
        inventory.put("Laptop", 1200);
        inventory.put("Phone", 800);
        String key = sc.nextLine().trim();
        // TODO: Print the price of the key
        System.out.println(inventory.get(key));
    }
}`,
      python: `inventory = {"Laptop": 1200, "Phone": 800}
key = input().strip()
# TODO: print the price for the key
print(inventory[key])`,
      cpp: `#include <iostream>
#include <unordered_map>
#include <string>
using namespace std;
int main() {
    unordered_map<string, int> inventory;
    inventory["Laptop"] = 1200;
    inventory["Phone"] = 800;
    string key;
    getline(cin, key);
    cout << inventory[key] << endl;
    return 0;
}`,
      c: `#include <stdio.h>
#include <string.h>
struct Item { char name[50]; int price; };
int main() {
    struct Item inv[2] = {{"Laptop", 1200}, {"Phone", 800}};
    char key[50];
    fgets(key, 50, stdin);
    key[strcspn(key, "\n")] = 0;
    for (int i = 0; i < 2; i++) {
        if (strcmp(inv[i].name, key) == 0) { printf("%d\n", inv[i].price); break; }
    }
    return 0;
}`,
      js: `const lines = [];
process.stdin.on('data', d => lines.push(...d.toString().split('\n')));
process.stdin.on('end', () => {
    const inventory = { "Laptop": 1200, "Phone": 800 };
    const key = lines[0].trim();
    console.log(inventory[key]);
});`
    },
    testCases: [
      { input: "Laptop", expectedOutput: "1200" },
      { input: "Phone", expectedOutput: "800" }
    ],
    expectedKeywords: ["laptop", "1200"],
    solutionHint: "Add 'Laptop'->1200 and 'Phone'->800 to the map; read a key from stdin and print its value.",
    quiz: {
      question: "What is the average time complexity for searching a key in a HashMap/Unordered Map?",
      options: ["O(1) Constant Time", "O(n) Linear Time", "O(log n) Logarithmic Time", "O(n^2) Quadratic Time"],
      answer: 0,
      explanation: "HashMaps use hash functions to provide O(1) average constant time complexity for insertions and key lookups."
    }
  },
  {
    keywords: ["algorithm", "binary search", "two-pointer", "sliding window", "recursion", "leetcode"],
    topic: "Binary Search & Search Algorithms",
    exampleTitle: "Reference Example: Standard Binary Search",
    exampleProblem: "Search for a target value in a sorted array using binary search algorithm.",
    exampleCode: {
      java: `// Java Solution
public int binarySearch(int[] arr, int target) {
    int low = 0, high = arr.length - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`,
      python: `# Python Solution
def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
      cpp: `// C++ Solution
int binarySearch(vector<int>& arr, int target) {
    int low = 0, high = arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`,
      c: `/* C Solution */
int binarySearch(int arr[], int size, int target) {
    int low = 0, high = size - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`,
      js: `// JavaScript Solution
function binarySearch(arr, target) {
  let low = 0, high = arr.length - 1;
  while (low <= high) {
    let mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`
    },
    newProblemTitle: "Practice Challenge: Search Target in Sorted Array",
    newProblem: "Write a complete program that reads a target integer from stdin, performs binary search on the sorted array [2, 5, 8, 12, 16, 23, 38, 42, 55, 72], and prints the index (0-based) or -1 if not found.",
    starterCode: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int[] arr = {2, 5, 8, 12, 16, 23, 38, 42, 55, 72};
        int target = sc.nextInt();
        int low = 0, high = arr.length - 1, result = -1;
        // TODO: binary search loop
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) { result = mid; break; }
            else if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        System.out.println(result);
    }
}`,
      python: `arr = [2, 5, 8, 12, 16, 23, 38, 42, 55, 72]
target = int(input())
low, high, result = 0, len(arr) - 1, -1
# TODO: binary search loop
while low <= high:
    mid = (low + high) // 2
    if arr[mid] == target:
        result = mid
        break
    elif arr[mid] < target:
        low = mid + 1
    else:
        high = mid - 1
print(result)`,
      cpp: `#include <iostream>
using namespace std;
int main() {
    int arr[] = {2, 5, 8, 12, 16, 23, 38, 42, 55, 72};
    int n = 10, target, low = 0, high = n - 1, result = -1;
    cin >> target;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) { result = mid; break; }
        else if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    cout << result << endl;
    return 0;
}`,
      c: `#include <stdio.h>
int main() {
    int arr[] = {2, 5, 8, 12, 16, 23, 38, 42, 55, 72};
    int n = 10, target, low = 0, high = n - 1, result = -1;
    scanf("%d", &target);
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) { result = mid; break; }
        else if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    printf("%d\n", result);
    return 0;
}`,
      js: `const lines = [];
process.stdin.on('data', d => lines.push(...d.toString().split('\n')));
process.stdin.on('end', () => {
    const arr = [2, 5, 8, 12, 16, 23, 38, 42, 55, 72];
    const target = parseInt(lines[0].trim());
    let low = 0, high = arr.length - 1, result = -1;
    while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        if (arr[mid] === target) { result = mid; break; }
        else if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    console.log(result);
});`
    },
    testCases: [
      { input: "42", expectedOutput: "7" },
      { input: "2",  expectedOutput: "0" },
      { input: "99", expectedOutput: "-1" }
    ],
    expectedKeywords: ["low", "high", "mid"],
    solutionHint: "Calculate mid = low + (high - low) / 2 inside a while (low <= high) loop; compare arr[mid] to target.",
    quiz: {
      question: "What requirement MUST a dataset satisfy before Binary Search can be applied?",
      options: ["The array elements must be sorted", "The array must contain only even numbers", "The array size must be a power of 2", "The array must be empty"],
      answer: 0,
      explanation: "Binary Search relies on ordering to eliminate half of the dataset at each step."
    }
  },
  {
    keywords: ["closure", "event loop", "promise", "async", "javascript", "js"],
    topic: "Functions & Closures",
    exampleTitle: "Reference Example: Counter Generator Function",
    exampleProblem: "Create a closure or stateful function that increments a private counter variable.",
    exampleCode: {
      java: `// Java Supplier Class
class Counter {
    private int count = 0;
    public int increment() { return ++count; }
}`,
      python: `# Python Closure
def create_counter():
    count = 0
    def increment():
        nonlocal count
        count += 1
        return count
    return increment`,
      cpp: `// C++ Stateful Lambda
auto createCounter = [count = 0]() mutable {
    return ++count;
};`,
      c: `/* C Static Variable */
int incrementCounter() {
    static int count = 0;
    return ++count;
}`,
      js: `// JavaScript Closure
function createCounter() {
  let count = 0;
  return function increment() {
    count++;
    return count;
  };
}`
    },
    newProblemTitle: "Practice Challenge: Private Discount Calculator",
    newProblem: "Write a function createDiscountCalculator(discountRate) that returns a function or calculates price minus discount.",
    starterCode: {
      java: `// Java Solution
public double applyDiscount(double price, double discountRate) {
    // TODO: return price * (1.0 - discountRate)
}`,
      python: `# Python Solution
def create_discount_calculator(discount_rate):
    # TODO: return inner function calculate_price(price)
    pass`,
      cpp: `// C++ Solution
double applyDiscount(double price, double discountRate) {
    // TODO: return price * (1.0 - discountRate);
}`,
      c: `/* C Solution */
double applyDiscount(double price, double discountRate) {
    return price * (1.0 - discountRate);
}`,
      js: `// JavaScript Solution
function createDiscountCalculator(discountRate) {
  // TODO: return inner function calculatePrice(price)
}`
    },
    expectedKeywords: ["discount", "return"],
    solutionHint: "The function accepts discountRate and returns price * (1 - discountRate).",
    quiz: {
      question: "What is a closure in programming?",
      options: [
        "A function that retains access to its outer lexical scope variables even after the outer function has returned",
        "A method used to close database connections",
        "A CSS styling property for hidden elements",
        "A built-in HTML form element"
      ],
      answer: 0,
      explanation: "Closures capture variables from their enclosing lexical scope, preserving state across function invocations."
    }
  },
  {
    keywords: ["sql", "join", "index", "database", "postgres", "mysql", "acid"],
    topic: "SQL Queries & Database Joins",
    exampleTitle: "Reference Example: INNER JOIN & Index Lookup",
    exampleProblem: "Join users and orders table on user_id filtered by user status.",
    exampleCode: {
      java: `// SQL Query string in Java JDBC
String sql = "SELECT u.name, o.total FROM users u " +
             "INNER JOIN orders o ON u.id = o.user_id " +
             "WHERE u.status = 'ACTIVE'";`,
      python: `# SQL Query string in Python
query = """
SELECT u.name, o.total FROM users u
INNER JOIN orders o ON u.id = o.user_id
WHERE u.status = 'ACTIVE'
"""`,
      cpp: `// SQL Query string in C++
string query = "SELECT u.name, o.total FROM users u INNER JOIN orders o ON u.id = o.user_id WHERE u.status = 'ACTIVE';";`,
      c: `/* SQL Query string in C */
const char* query = "SELECT u.name, o.total FROM users u INNER JOIN orders o ON u.id = o.user_id WHERE u.status = 'ACTIVE';";`,
      js: `// SQL Query in JavaScript
const query = \`
  SELECT u.name, o.total FROM users u
  INNER JOIN orders o ON u.id = o.user_id
  WHERE u.status = 'ACTIVE'
\`;`
    },
    newProblemTitle: "Practice Challenge: Active Subscriptions SQL Query",
    newProblem: "Write an SQL query that selects user name and plan_name by joining users and subscriptions tables on user_id where status is 'ACTIVE'.",
    starterCode: {
      java: `// Write SQL Query
SELECT u.name, s.plan_name
FROM users u
-- TODO: INNER JOIN subscriptions s ON u.id = s.user_id
-- TODO: WHERE status = 'ACTIVE'`,
      python: `# Write SQL Query
SELECT u.name, s.plan_name
FROM users u
# TODO: INNER JOIN subscriptions s ON u.id = s.user_id
# TODO: WHERE status = 'ACTIVE'`,
      cpp: `// Write SQL Query
SELECT u.name, s.plan_name
FROM users u
// TODO: INNER JOIN subscriptions s ON u.id = s.user_id
// TODO: WHERE status = 'ACTIVE'`,
      c: `/* Write SQL Query */
SELECT u.name, s.plan_name
FROM users u
/* TODO: INNER JOIN subscriptions s ON u.id = s.user_id */
/* TODO: WHERE status = 'ACTIVE' */`,
      js: `// Write SQL Query
SELECT u.name, s.plan_name
FROM users u
// TODO: INNER JOIN subscriptions s ON u.id = s.user_id
// TODO: WHERE status = 'ACTIVE'`
    },
    expectedKeywords: ["select", "join", "on", "where"],
    solutionHint: "Use INNER JOIN subscriptions s ON u.id = s.user_id WHERE s.status = 'ACTIVE'",
    quiz: {
      question: "Which type of SQL join returns only rows where there is a match in both tables?",
      options: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL OUTER JOIN"],
      answer: 0,
      explanation: "INNER JOIN selects records that have matching values in both joined tables."
    }
  }
];

function getTopicExercise(taskText) {
  if (!taskText) return TOPIC_EXERCISES_MAP[0];
  const lower = taskText.toLowerCase();
  for (const item of TOPIC_EXERCISES_MAP) {
    if (item.keywords.some(kw => lower.includes(kw))) {
      return item;
    }
  }
  return {
    topic: "Technical Practice & Problem Solving",
    exampleTitle: "Reference Example: Best Practice Code Structure",
    exampleProblem: "Demonstrate clean code structure with exception handling.",
    exampleCode: {
      java: `public class ExampleSolution {
    public static boolean execute(String task) {
        System.out.println("Processing: " + task);
        return true;
    }
}`,
      python: `def execute(task):
    print("Processing:", task)
    return True`,
      cpp: `#include <iostream>
bool execute(std::string task) {
    std::cout << "Processing: " << task << std::endl;
    return true;
}`,
      c: `#include <stdio.h>
int execute(const char* task) {
    printf("Processing: %s\n", task);
    return 1;
}`,
      js: `function execute(task) {
  console.log("Processing:", task);
  return true;
}`
    },
    newProblemTitle: "Practice Challenge: Write Modular Function",
    newProblem: `Write a code snippet or function implementation for: "${taskText}" that handles input parameters and returns a valid result.`,
    starterCode: {
      java: `public boolean solveProblem(String input) {\n    // TODO: Add implementation logic\n    return true;\n}`,
      python: `def solve_problem(input_val):\n    # TODO: Add implementation logic\n    return True`,
      cpp: `bool solveProblem(string input) {\n    // TODO: Add implementation logic\n    return true;\n}`,
      c: `int solveProblem(const char* input) {\n    // TODO: Add implementation logic\n    return 1;\n}`,
      js: `function solveProblem(input) {\n  // TODO: Add implementation logic\n  return true;\n}`
    },
    expectedKeywords: ["return"],
    solutionHint: "Write a function or code block that processes the input and returns a value.",
    quiz: {
      question: `What is the primary engineering goal when implementing: "${taskText}"?`,
      options: [
        "Building clean, maintainable, and type-safe code following industry best practices",
        "Writing unreadable code without error handling",
        "Bypassing automated testing procedures",
        "Hardcoding static values in production databases"
      ],
      answer: 0,
      explanation: "Industry best practices emphasize writing clean, modular code with appropriate error handling and automated test coverage."
    }
  };
}

const ROLE_ROADMAPS = {
  "Software Engineer": {
    day30: {
      title: "Day 1–30: Core Computer Science & Algorithmic Foundations",
      focus: "Master Data Structures, Algorithms, and Core OOP Principles",
      weeks: [
        { week: "Week 1", goal: "Data Structures Mastery", tasks: ["Arrays, Linked Lists, HashMaps, Stacks & Queues", "Solve 15 LeetCode Easy/Medium array & string problems", "Review Time & Space Complexity (Big-O Notation)"] },
        { week: "Week 2", goal: "Algorithms & Problem Solving", tasks: ["Two-Pointers, Sliding Window, Binary Search", "Tree traversals (BFS/DFS) and Recursion fundamentals", "Complete 15 LeetCode Medium algorithm questions"] },
        { week: "Week 3", goal: "Object-Oriented Design & Clean Code", tasks: ["SOLID design principles & design patterns (Factory, Singleton, Observer)", "Write clean, modular code with exception handling", "Practice basic Low-Level Design (LLD) interviews"] },
        { week: "Week 4", goal: "Database & SQL Foundations", tasks: ["Relational Database Design (Normalization, Indexes, Constraints)", "Write complex SQL joins, group-by, and nested queries", "Understand ACID properties and transaction isolation levels"] },
      ],
      skills: ["Data Structures", "Algorithms", "Java/Python", "SQL", "OOP", "Git"],
      deliverable: "100% completion of 40 LeetCode problems & clean GitHub repository of solved algorithms.",
      pitfall: "Don't jump into building complex apps before mastering basic data structures and problem solving."
    },
    day60: {
      title: "Day 31–60: System Design & Production Application",
      focus: "Build a Scalable Microservices or Monolithic Backend Engine",
      weeks: [
        { week: "Week 5", goal: "Backend Framework Deep Dive", tasks: ["Spring Boot / Node.js Express architecture setup", "Implement RESTful endpoints with OpenAPI/Swagger documentation", "Set up PostgreSQL / MySQL database integration with ORM"] },
        { week: "Week 6", goal: "Security & Authentication", tasks: ["Implement JWT authentication & role-based access control (RBAC)", "Secure API against SQL Injection, XSS, and CORS attacks", "Add password hashing (BCrypt) and input validation"] },
        { week: "Week 7", goal: "Performance & Caching", tasks: ["Integrate Redis caching to reduce database latency", "Implement async task queues (RabbitMQ/Kafka/BullMQ)", "Add query indexing and benchmark API throughput"] },
        { week: "Week 8", goal: "Containerization & Deployment", tasks: ["Write multi-stage Dockerfiles for backend services", "Deploy containerized app on AWS EC2 / Render / DigitalOcean", "Set up GitHub Actions CI/CD for automated testing"] },
      ],
      skills: ["Spring Boot / Node.js", "REST API", "Docker", "Redis", "PostgreSQL", "CI/CD"],
      deliverable: "Live hosted REST API with Docker containerization, Swagger docs, and GitHub repository.",
      pitfall: "Avoid tutorial hell—customize project business logic and add unit tests to stand out."
    },
    day90: {
      title: "Day 61–90: High-Level System Design, Resume & Interview Prep",
      focus: "System Design, Mock Interviews & Aggressive Job Applications",
      weeks: [
        { week: "Week 9", goal: "High-Level System Design (HLD)", tasks: ["Study Load Balancing, Caching, Sharding, Microservices vs Monolith", "Design Youtube/URL Shortener/Rate Limiter architecture", "Read 'Designing Data-Intensive Applications' key chapters"] },
        { week: "Week 10", goal: "Resume & Portfolio Optimization", tasks: ["Quantify impact in resume bullet points (e.g. 'Reduced latency by 40%')", "Build a professional developer portfolio website with live demo links", "Optimize LinkedIn profile with targeted keywords"] },
        { week: "Week 11", goal: "Mock Technical Interviews", tasks: ["Perform 5+ mock coding & system design interviews on Pramp / interviewing.io", "Refine behavioral STAR method answers for leadership & teamwork", "Practice whiteboarding and speaking through problem-solving steps"] },
        { week: "Week 12", goal: "Job Applications & Referral Outreach", tasks: ["Apply to 15+ target companies per week on LinkedIn / Wellfound / Indeed", "Reach out to tech recruiters and alumni for direct referrals", "Track job application statuses in a spreadsheet"] },
      ],
      skills: ["System Design", "Mock Interviews", "Resume Optimization", "Behavioral STAR", "Networking"],
      deliverable: "50+ submitted job applications, polished portfolio, and completed technical mock interviews.",
      pitfall: "Don't send generic resumes—tailor your key skills to match specific job descriptions."
    }
  },
  "Frontend Developer": {
    day30: {
      title: "Day 1–30: Advanced JavaScript & Modern React Ecosystem",
      focus: "Master TypeScript, React Hooks, and Component Architecture",
      weeks: [
        { week: "Week 1", goal: "Modern JavaScript (ES6+)", tasks: ["Master Closures, Event Loop, Promises, Async/Await", "Deep dive into DOM manipulation, Event Delegation, Prototype inheritance", "Solve 20 JS coding challenges on Codewars/FreeCodeCamp"] },
        { week: "Week 2", goal: "TypeScript Essentials", tasks: ["Learn TypeScript Interfaces, Types, Generics, and Enums", "Convert existing JS projects into strict TypeScript", "Configure tsconfig.json and solve typing errors"] },
        { week: "Week 3", goal: "React Fundamentals & Hooks", tasks: ["Master useState, useEffect, useMemo, useCallback, useRef", "Understand React Virtual DOM reconciliation and render lifecycle", "Build reusable custom React hooks"] },
        { week: "Week 4", goal: "State Management & Styling", tasks: ["Learn Redux Toolkit / Zustand for global state management", "Master Tailwind CSS, CSS Flexbox/Grid, and responsive design", "Implement dark mode theme switching"] },
      ],
      skills: ["JavaScript ES6+", "TypeScript", "React", "Tailwind CSS", "Redux/Zustand"],
      deliverable: "Library of 5 custom React hooks and 3 responsive UI components in TypeScript.",
      pitfall: "Don't rely only on plain CSS—mastering Tailwind CSS and TypeScript is required by modern employers."
    },
    day60: {
      title: "Day 31–60: High-Performance Next.js & SaaS Dashboard",
      focus: "Build a Full-Featured Production Web Application",
      weeks: [
        { week: "Week 5", goal: "Next.js & Server Components", tasks: ["Master Next.js App Router, SSR, SSG, and Server Actions", "Integrate NextAuth.js for social authentication", "Connect frontend with REST/GraphQL APIs"] },
        { week: "Week 6", goal: "Data Visualization & Charts", tasks: ["Integrate Recharts / Chart.js for interactive analytics", "Build dynamic filters, sorting, and pagination controls", "Handle API loading states, skeletons, and error boundaries"] },
        { week: "Week 7", goal: "Performance & Web Vitals", tasks: ["Optimize Lighthouse score (LCP, CLS, FID)", "Implement image optimization, lazy loading, and code splitting", "Conduct web accessibility (a11y) audit"] },
        { week: "Week 8", goal: "Testing & Deployment", tasks: ["Write unit & integration tests using Jest & React Testing Library", "Deploy application on Vercel / Netlify with custom domain", "Configure automated Vercel preview deployments"] },
      ],
      skills: ["Next.js", "Recharts", "Web Vitals", "Jest", "Vercel", "Accessibility"],
      deliverable: "Live hosted SaaS Dashboard with analytics charts, authentication, and 95+ Lighthouse performance score.",
      pitfall: "Avoid slow page loads—always test bundle size and image compression before deploying."
    },
    day90: {
      title: "Day 61–90: Frontend Architecture, Portfolio & Interview Prep",
      focus: "Frontend System Design, Live Demos & Job Applications",
      weeks: [
        { week: "Week 9", goal: "Frontend System Design", tasks: ["Study Micro-frontends, Component Libraries, Design Systems", "Design Infinite Scroll, Autocomplete Search, File Uploader", "Understand browser caching, Service Workers, and PWA"] },
        { week: "Week 10", goal: "Interactive Portfolio Showcase", tasks: ["Build a high-end personal portfolio website showcasing live project demos", "Add GitHub links, live preview embeds, and downloadable resume", "Record 1-minute video walkthroughs of your projects"] },
        { week: "Week 11", goal: "Frontend Interview Coding", tasks: ["Practice live JS Machine Coding challenges (Accordion, Modal, Carousel)", "Review React interview questions (re-render triggers, context API)", "Practice behavioral questions using STAR method"] },
        { week: "Week 12", goal: "Targeted Job Applications", tasks: ["Apply to 20+ Frontend Developer roles weekly", "Reach out to Tech Leads and Engineering Managers on LinkedIn", "Track interview pipeline and follow up after interviews"] },
      ],
      skills: ["Frontend System Design", "Machine Coding", "Portfolio", "Lighthouse", "Networking"],
      deliverable: "Polished live portfolio, 3 production web apps, and completed frontend machine coding interviews.",
      pitfall: "Ensure all portfolio project live demo links work flawlessly on mobile browsers."
    }
  },
  "Backend Developer": {
    day30: {
      title: "Day 1–30: Core Backend Architecture & Database Optimization",
      focus: "Master Server Frameworks, SQL, and Data Modeling",
      weeks: [
        { week: "Week 1", goal: "Java Spring Boot / Node.js Mastery", tasks: ["Understand Spring IoC / Express middleware pipelines", "Implement RESTful architecture and HTTP protocol status codes", "Write clean Controller-Service-Repository pattern code"] },
        { week: "Week 2", goal: "Database Design & SQL Optimization", tasks: ["Design 3rd Normal Form relational schemas (MySQL/Postgres)", "Write complex JOIN queries, subqueries, and aggregation", "Implement B-Tree indexes and analyze EXPLAIN execution plans"] },
        { week: "Week 3", goal: "ORM & Transaction Management", tasks: ["Master JPA / Hibernate / Prisma ORM mappings", "Handle N+1 query problems and lazy loading optimizations", "Configure database transaction isolation levels"] },
        { week: "Week 4", goal: "Authentication & Authorization", tasks: ["Implement OAuth2 & JWT token generation and validation", "Set up Role-Based Access Control (RBAC)", "Implement rate limiting and request sanitization"] },
      ],
      skills: ["Spring Boot / Node.js", "SQL", "PostgreSQL", "JPA/Hibernate", "JWT"],
      deliverable: "Fully documented RESTful API with database indexing and JWT security.",
      pitfall: "Don't neglect database indexing—slow SQL queries destroy backend performance."
    },
    day60: {
      title: "Day 31–60: Microservices, Message Queues & Containerization",
      focus: "Build Distributed Systems with Caching & Asynchronous Queues",
      weeks: [
        { week: "Week 5", goal: "Caching & In-Memory Databases", tasks: ["Integrate Redis for session management and response caching", "Implement Cache-Aside and Write-Through caching patterns", "Benchmark latency improvements with Redis"] },
        { week: "Week 6", goal: "Message Queues & Async Processing", tasks: ["Implement RabbitMQ / Apache Kafka for event-driven architecture", "Build asynchronous background worker jobs", "Handle dead-letter queues and message retry mechanisms"] },
        { week: "Week 7", goal: "Docker & Container Orchestration", tasks: ["Write optimized Dockerfiles and Docker Compose files", "Spin up multi-container setup (Backend, Postgres, Redis, RabbitMQ)", "Understand Kubernetes Pods, Services, and Deployments"] },
        { week: "Week 8", goal: "CI/CD & Cloud Deployment", tasks: ["Create GitHub Actions pipeline for unit & integration tests", "Deploy backend cluster on AWS EC2 / Render / Railway", "Configure HTTPS SSL certificates and domain routing"] },
      ],
      skills: ["Redis", "RabbitMQ / Kafka", "Docker", "Microservices", "AWS"],
      deliverable: "Distributed backend system deployed with Docker, Redis caching, and message queues.",
      pitfall: "Avoid tight coupling—use asynchronous messaging for heavy background tasks."
    },
    day90: {
      title: "Day 61–90: System Design, Reliability & Job Applications",
      focus: "High-Availability System Design & Backend Technical Hiring",
      weeks: [
        { week: "Week 9", goal: "Distributed System Design", tasks: ["Study CAP Theorem, Eventual Consistency, Distributed Transactions", "Design Rate Limiter, Notification System, E-Commerce API", "Understand API Gateways and Service Mesh"] },
        { week: "Week 10", goal: "Monitoring & Observability", tasks: ["Set up Prometheus metrics collection and Grafana dashboard", "Implement centralized logging (ELK / CloudWatch)", "Conduct load testing with Apache JMeter / k6"] },
        { week: "Week 11", goal: "Backend Technical Interview Prep", tasks: ["Practice concurrency & multithreading interview questions", "Review database locking mechanisms and system design scenarios", "Perform 5 mock technical interviews"] },
        { week: "Week 12", goal: "Aggressive Hiring Outreach", tasks: ["Apply to 25+ Backend Engineering positions weekly", "Connect directly with Engineering Directors and Tech Recruiter leads", "Track interview rounds and secure job offers"] },
      ],
      skills: ["System Design", "Prometheus/Grafana", "Load Testing", "Concurrency", "Hiring Outreach"],
      deliverable: "Live scalable backend engine with Grafana monitoring and 50+ submitted applications.",
      pitfall: "Make sure you can explain every architectural decision in your project during interviews."
    }
  },
  "Data Scientist": {
    day30: {
      title: "Day 1–30: Python Data Stack & Machine Learning Fundamentals",
      focus: "Master Data Analysis, Statistics, and Scikit-Learn",
      weeks: [
        { week: "Week 1", goal: "Python Data Analysis Stack", tasks: ["Master Pandas DataFrames, NumPy vectorization, and data cleaning", "Perform Exploratory Data Analysis (EDA) on real-world datasets", "Visualize distributions using Matplotlib and Seaborn"] },
        { week: "Week 2", goal: "Statistics & Probability", tasks: ["Hypothesis Testing (t-test, ANOVA, Chi-Square)", "Probability distributions, Central Limit Theorem, P-values", "Feature Correlation and Multicollinearity analysis"] },
        { week: "Week 3", goal: "Supervised Learning Models", tasks: ["Linear & Logistic Regression, Decision Trees, Random Forests", "Hyperparameter tuning using GridSearchCV and RandomSearchCV", "Evaluate models using Precision, Recall, F1-Score, ROC-AUC"] },
        { week: "Week 4", goal: "Unsupervised & Advanced ML", tasks: ["K-Means Clustering, PCA dimensionality reduction", "XGBoost and LightGBM gradient boosting models", "Handle imbalanced datasets with SMOTE technique"] },
      ],
      skills: ["Python", "Pandas", "NumPy", "Scikit-Learn", "Statistics", "XGBoost"],
      deliverable: "3 Kaggle Jupyter Notebooks demonstrating EDA and Machine Learning pipeline.",
      pitfall: "Don't just run model.fit()—spend 80% of your time understanding feature engineering."
    },
    day60: {
      title: "Day 31–60: Deep Learning, NLP & Streamlit Web Deployment",
      focus: "Build and Deploy End-to-End Machine Learning Web Applications",
      weeks: [
        { week: "Week 5", goal: "Deep Learning Foundations", tasks: ["Learn PyTorch / TensorFlow fundamentals and Neural Networks", "Build Multilayer Perceptron (MLP) for classification", "Understand Loss functions, Optimizers (Adam, SGD), Backpropagation"] },
        { week: "Week 6", goal: "Natural Language Processing (NLP)", tasks: ["Text cleaning, Tokenization, TF-IDF, Word2Vec embeddings", "Build sentiment analysis / text classifier with spaCy & NLTK", "Intro to Transformer models (BERT, Hugging Face)"] },
        { week: "Week 7", goal: "Model API & Web Dashboard", tasks: ["Export trained models using Joblib / Pickle / ONNX", "Build FastAPI / Flask REST API for model predictions", "Build an interactive Streamlit / Gradio web application"] },
        { week: "Week 8", goal: "Cloud Deployment & MLOps Basics", tasks: ["Dockerize ML model application", "Deploy live Streamlit dashboard on Streamlit Cloud / HuggingFace Spaces", "Set up Git LFS for large model weight tracking"] },
      ],
      skills: ["PyTorch", "NLP", "FastAPI", "Streamlit", "Hugging Face", "Docker"],
      deliverable: "Live hosted AI Web Application predicting model outcomes from user inputs.",
      pitfall: "Ensure model endpoints handle unexpected user input formats gracefully."
    },
    day90: {
      title: "Day 61–90: Portfolio, Kaggle Case Studies & Hiring Outreach",
      focus: "Build Data Portfolio, Practice ML Case Studies & Secure Interviews",
      weeks: [
        { week: "Week 9", goal: "Real-World ML Case Studies", tasks: ["Study Customer Churn Prediction, Recommender Systems, Fraud Detection", "Write technical blog posts on Medium / Hashnode explaining your models", "Achieve Top 20% ranking in a Kaggle competition"] },
        { week: "Week 10", goal: "Data Science Portfolio Website", tasks: ["Publish clean GitHub repositories with detailed READMEs and architecture diagrams", "Link live Streamlit apps and interactive Jupyter Notebooks", "Optimize LinkedIn for Data Scientist / ML Engineer roles"] },
        { week: "Week 11", goal: "ML Technical Interviews", tasks: ["Practice ML coding questions (implement KNN/K-Means from scratch)", "Review Statistics & ML theory interview questions", "Perform mock technical interviews"] },
        { week: "Week 12", goal: "Targeted Data Science Hiring", tasks: ["Apply to 20+ Data Science roles per week", "Connect with Lead Data Scientists and Analytics Managers", "Present portfolio projects confidently during interview loops"] },
      ],
      skills: ["Kaggle", "Technical Writing", "ML Case Studies", "Portfolio", "Hiring Outreach"],
      deliverable: "Published technical articles, Kaggle credentials, and live AI portfolio.",
      pitfall: "Be prepared to explain business impact and ROI of your Machine Learning models."
    }
  }
};

export default function Roadmap() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const careerRecommendations = state?.result?.career_recommendations || [];
  const defaultRole = state?.activeRole?.role || careerRecommendations[0]?.role || "Software Engineer";

  const [selectedRole, setSelectedRole] = useState(defaultRole);
  const [activePhase, setActivePhase] = useState("day30");
  const [completedTasks, setCompletedTasks] = useState({});
  // taskProgress tracks per-task {codeDone, quizDone}
  const [taskProgress, setTaskProgress] = useState({});
  const [practiceModal, setPracticeModal] = useState(null);
  const [activeLang, setActiveLang] = useState("java");
  const [activeModalTab, setActiveModalTab] = useState("code");
  const [userCode, setUserCode] = useState("");
  const [userInput, setUserInput] = useState(""); // custom stdin input
  const [customRunResult, setCustomRunResult] = useState(null); // { output, error }
  const [isCustomRunning, setIsCustomRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);
  const [submissionSuccess, setSubmissionSuccess] = useState(null);
  const [quizOption, setQuizOption] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [testResults, setTestResults] = useState(null); // array of {index,input,expectedOutput,actualOutput,passed}
  const [hasSavedProgress, setHasSavedProgress] = useState(false);

  const BACKEND = "http://localhost:8080";

  const activeRoadmapData = ROLE_ROADMAPS[selectedRole] || ROLE_ROADMAPS["Software Engineer"];
  const currentPhaseData = activeRoadmapData[activePhase];

  // ─── Check if both code AND quiz are done ───────────────────────────────────
  const isTaskFullyCompleted = useCallback((taskKey) => {
    const p = taskProgress[taskKey];
    return p?.codeDone && p?.quizDone;
  }, [taskProgress]);

  // Mark task as fully completed when both flags are set
  useEffect(() => {
    if (!practiceModal) return;
    const { taskKey } = practiceModal;
    if (isTaskFullyCompleted(taskKey)) {
      setCompletedTasks((prev) => ({ ...prev, [taskKey]: true }));
      // Clear backend progress after full completion
      fetch(`${BACKEND}/api/progress?taskKey=${encodeURIComponent(taskKey)}`, { method: "DELETE" }).catch(() => {});
      setPracticeModal(null);
      setUserCode("");
      setUserInput("");
      setCustomRunResult(null);
      setTestResults(null);
      setSubmissionError(null);
      setSubmissionSuccess(null);
      setQuizOption(null);
    }
  }, [taskProgress, practiceModal, isTaskFullyCompleted]);

  // ─── Auto-save progress to backend whenever state changes ──────────────────
  useEffect(() => {
    if (!practiceModal) return;
    const { taskKey } = practiceModal;
    const body = {
      taskKey,
      language: activeLang,
      code: userCode,
      activeTab: activeModalTab,
      quizOption: quizOption,
      codeDone: !!(taskProgress[taskKey]?.codeDone),
      quizDone: !!(taskProgress[taskKey]?.quizDone),
    };
    const timer = setTimeout(() => {
      fetch(`${BACKEND}/api/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [activeLang, userCode, activeModalTab, quizOption, taskProgress, practiceModal]);

  // ─── Load saved progress when modal opens ─────────────────────────────────
  const loadSavedProgress = useCallback((taskKey, exercise) => {
    fetch(`${BACKEND}/api/progress?taskKey=${encodeURIComponent(taskKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((saved) => {
        if (saved) {
          setHasSavedProgress(true);
          setActiveLang(saved.language || "java");
          setActiveModalTab(saved.activeTab || "code");
          const code = saved.code ||
            (typeof exercise.starterCode === "object" ? exercise.starterCode[saved.language || "java"] : exercise.starterCode) || "";
          setUserCode(code);
          setQuizOption(saved.quizOption != null ? saved.quizOption : null);
          setTaskProgress((prev) => ({
            ...prev,
            [taskKey]: {
              codeDone: saved.codeDone || false,
              quizDone: saved.quizDone || false,
            },
          }));
        } else {
          setHasSavedProgress(false);
        }
      })
      .catch(() => setHasSavedProgress(false));
  }, []);

  // ─── Open modal ────────────────────────────────────────────────────────────
  const openModal = (taskKey, taskText) => {
    const exercise = getTopicExercise(taskText);
    setPracticeModal({ taskKey, taskText, exercise });
    // Default state
    setActiveLang("java");
    setActiveModalTab("code");
    const starter = typeof exercise.starterCode === "object" ? exercise.starterCode.java : exercise.starterCode;
    setUserCode(starter || "");
    setShowHint(false);
    setSubmissionError(null);
    setSubmissionSuccess(null);
    setTestResults(null);
    setCustomRunResult(null);
    setUserInput("");
    setQuizOption(null);
    setHasSavedProgress(false);
    // Then check for saved progress
    loadSavedProgress(taskKey, exercise);
  };

  const handleTaskClick = (taskKey, taskText) => {
    const isChecked = !!completedTasks[taskKey];
    if (isChecked) {
      setCompletedTasks((prev) => ({ ...prev, [taskKey]: false }));
    } else {
      openModal(taskKey, taskText);
    }
  };

  const handleLangChange = (langKey) => {
    setActiveLang(langKey);
    const exercise = practiceModal?.exercise;
    if (exercise?.starterCode) {
      const code = typeof exercise.starterCode === "object" ? exercise.starterCode[langKey] : exercise.starterCode;
      setUserCode(code || "");
    }
    setTestResults(null);
    setCustomRunResult(null);
    setSubmissionError(null);
    setSubmissionSuccess(null);
  };

  // ─── Run code against backend /api/execute ─────────────────────────────────
  const handleRunCode = async () => {
    if (!userCode.trim()) {
      setSubmissionError("Please write your code solution before running.");
      return;
    }
    setIsExecuting(true);
    setSubmissionError(null);
    setSubmissionSuccess(null);
    setTestResults(null);

    const exercise = practiceModal.exercise;
    const testCases = exercise.testCases || [
      { input: exercise.sampleInput || "", expectedOutput: exercise.sampleOutput || "" }
    ];

    try {
      const res = await fetch(`${BACKEND}/api/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: activeLang, code: userCode, testCases }),
      });
      const data = await res.json();
      setTestResults(data.results || []);
      if (data.passed) {
        setSubmissionSuccess("✅ All test cases passed! Code verified.");
        setSubmissionError(null);
        setTaskProgress((prev) => ({
          ...prev,
          [practiceModal.taskKey]: {
            ...prev[practiceModal.taskKey],
            codeDone: true,
          },
        }));
      } else {
        setSubmissionError(data.message || "❌ Some test cases failed. Check results below.");
      }
    } catch (err) {
      setSubmissionError("❌ Could not connect to the execution engine. Make sure the backend is running.");
    } finally {
      setIsExecuting(false);
    }
  };

  // ─── Run code with custom user input (no test-case matching) ────────────────
  const handleCustomRun = async () => {
    if (!userCode.trim()) {
      setCustomRunResult({ error: "Please write your code before running." });
      return;
    }
    setIsCustomRunning(true);
    setCustomRunResult(null);
    try {
      // Send a single pseudo-test-case with the user's custom input; ignore pass/fail
      const res = await fetch(`${BACKEND}/api/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: activeLang,
          code: userCode,
          testCases: [{ input: userInput, expectedOutput: "__SKIP__" }],
        }),
      });
      const data = await res.json();
      const first = data.results?.[0];
      if (first) {
        if (first.error) {
          setCustomRunResult({ error: first.error });
        } else {
          setCustomRunResult({ output: first.actualOutput ?? "(no output)" });
        }
      } else if (data.message) {
        setCustomRunResult({ error: data.message });
      } else {
        setCustomRunResult({ output: "(no output)" });
      }
    } catch {
      setCustomRunResult({ error: "❌ Could not connect to the execution engine. Make sure the backend is running." });
    } finally {
      setIsCustomRunning(false);
    }
  };

  // ─── Quiz submission ────────────────────────────────────────────────────────
  const handleQuizSubmit = () => {
    if (quizOption === null) {
      setSubmissionError("Please select an answer option for the quiz.");
      return;
    }
    if (quizOption === practiceModal.exercise.quiz?.answer) {
      setSubmissionSuccess("✅ Correct! Quiz passed.");
      setSubmissionError(null);
      setTaskProgress((prev) => ({
        ...prev,
        [practiceModal.taskKey]: {
          ...prev[practiceModal.taskKey],
          quizDone: true,
        },
      }));
    } else {
      setSubmissionError("❌ Incorrect answer. Review the explanation and try again.");
    }
  };

  // Calculate completion percentage for current phase
  const allCurrentTasks = currentPhaseData.weeks.flatMap((w) => w.tasks);
  const completedCount = allCurrentTasks.filter((t) => completedTasks[`${selectedRole}_${activePhase}_${t}`]).length;
  const progressPct = Math.round((completedCount / (allCurrentTasks.length || 1)) * 100);

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header navigation */}
        <div style={styles.topNav}>
          <button onClick={() => navigate(-1)} style={styles.backBtn}>
            ← Back to Report
          </button>
          <span style={styles.headerTag}>Interactive Career Accelerator</span>
        </div>

        <h1 style={styles.title}>30-60-90 Day Actionable Career Roadmap</h1>
        <p style={styles.subtitle}>
          A step-by-step Execution Plan to bridge your skill gap, build real-world portfolio projects, and secure technical job offers.
        </p>

        {/* Role Selector Tabs */}
        <div style={styles.card}>
          <p style={styles.cardLabel}>Select Your Target Career Path:</p>
          <div style={styles.roleGrid}>
            {Object.keys(ROLE_ROADMAPS).map((role) => (
              <button
                key={role}
                onClick={() => { setSelectedRole(role); setCompletedTasks({}); }}
                style={{
                  ...styles.roleBtn,
                  background: selectedRole === role ? "#38bdf8" : "#0f172a",
                  color: selectedRole === role ? "#0f172a" : "#cbd5e1",
                  borderColor: selectedRole === role ? "#38bdf8" : "#334155",
                }}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* Phase Selector Tabs */}
        <div style={styles.phaseTabs}>
          <button
            onClick={() => setActivePhase("day30")}
            style={{
              ...styles.phaseBtn,
              borderBottom: activePhase === "day30" ? "3px solid #38bdf8" : "3px solid transparent",
              color: activePhase === "day30" ? "#38bdf8" : "#94a3b8",
            }}
          >
            📌 Day 1 – 30 (Month 1: Core Skills)
          </button>
          <button
            onClick={() => setActivePhase("day60")}
            style={{
              ...styles.phaseBtn,
              borderBottom: activePhase === "day60" ? "3px solid #38bdf8" : "3px solid transparent",
              color: activePhase === "day60" ? "#38bdf8" : "#94a3b8",
            }}
          >
            🛠️ Day 31 – 60 (Month 2: Build & Portfolio)
          </button>
          <button
            onClick={() => setActivePhase("day90")}
            style={{
              ...styles.phaseBtn,
              borderBottom: activePhase === "day90" ? "3px solid #38bdf8" : "3px solid transparent",
              color: activePhase === "day90" ? "#38bdf8" : "#94a3b8",
            }}
          >
            🎯 Day 61 – 90 (Month 3: Interview & Hiring)
          </button>
        </div>

        {/* Phase Content */}
        <div style={styles.card}>
          <div style={styles.phaseHeader}>
            <div>
              <h2 style={styles.phaseTitle}>{currentPhaseData.title}</h2>
              <p style={{ color: "#38bdf8", fontWeight: 600, fontSize: "0.95rem" }}>
                Target Focus: {currentPhaseData.focus}
              </p>
            </div>

            {/* Progress tracker */}
            <div style={styles.progressBox}>
              <p style={{ color: "#cbd5e1", fontSize: "0.85rem", marginBottom: "0.2rem" }}>
                Verified Mastered: <b>{progressPct}%</b>
              </p>
              <div style={styles.progressTrack}>
                <div style={{ ...styles.progressFill, width: `${progressPct}%` }} />
              </div>
            </div>
          </div>

          {/* Must Master Skills */}
          <div style={{ margin: "1.2rem 0" }}>
            <p style={styles.sectionLabel}>Core Competencies to Master in this Phase:</p>
            <SkillBadges skills={currentPhaseData.skills} color="#38bdf8" />
          </div>

          {/* Weekly Milestones */}
          <div style={{ marginTop: "1.5rem" }}>
            <p style={styles.sectionLabel}>Week-by-Week Action Items (Write code solutions to complete milestones):</p>
            <div style={styles.weekGrid}>
              {currentPhaseData.weeks.map((w, idx) => (
                <div key={idx} style={styles.weekCard}>
                  <div style={styles.weekHeader}>
                    <span style={styles.weekBadge}>{w.week}</span>
                    <span style={styles.weekGoal}>{w.goal}</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                    {w.tasks.map((task, tIdx) => {
                      const taskText = typeof task === "string" ? task : task.text;
                      const resource = typeof task === "object" && task.url ? task : getTaskResource(taskText);
                      const taskKey = `${selectedRole}_${activePhase}_${taskText}`;
                      const isChecked = !!completedTasks[taskKey];

                      return (
                        <div key={tIdx} style={styles.taskCard}>
                          <div style={styles.taskTopRow}>
                            <label style={{ ...styles.taskItem, opacity: isChecked ? 0.7 : 1 }}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleTaskClick(taskKey, taskText)}
                                style={styles.checkbox}
                              />
                              <span style={{ textDecoration: isChecked ? "line-through" : "none", color: isChecked ? "#94a3b8" : "#cbd5e1", fontWeight: isChecked ? 400 : 600 }}>
                                {taskText}
                              </span>
                            </label>
                            {isChecked && (
                              <span style={styles.verifiedBadge}>✓ Verified Mastered</span>
                            )}
                          </div>

                          <div style={styles.taskActionRow}>
                            <button
                              onClick={() => openModal(taskKey, taskText)}
                              style={styles.verifyBtn}
                            >
                              💻 {isChecked ? "Review Code Problem" : "Solve Hands-On Problem →"}
                            </button>

                            <a
                              href={resource.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                ...styles.learnBadge,
                                background: `${resource.color || "#38bdf8"}18`,
                                color: resource.color || "#38bdf8",
                                borderColor: `${resource.color || "#38bdf8"}44`
                              }}
                              title={`Learn "${taskText}" on ${resource.platform}`}
                            >
                              📖 Learn on {resource.platform} ↗
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Key Deliverable & Pitfall Strategy */}
          <div style={styles.footerGrid}>
            <div style={styles.deliverableBox}>
              <p style={{ color: "#22c55e", fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.3rem" }}>
                🏆 Required Deliverable & Proof of Work:
              </p>
              <p style={{ color: "#cbd5e1", fontSize: "0.88rem" }}>{currentPhaseData.deliverable}</p>
            </div>
            <div style={styles.pitfallBox}>
              <p style={{ color: "#f59e0b", fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.3rem" }}>
                ⚠️ Pro Tip & Pitfall Avoidance:
              </p>
              <p style={{ color: "#cbd5e1", fontSize: "0.88rem" }}>{currentPhaseData.pitfall}</p>
            </div>
          </div>
        </div>

        {/* Interactive Code Problem & Quiz Modal */}
        {practiceModal && (
          <div style={styles.modalOverlay}>
            <div style={styles.modalContent}>

              {/* Modal Header */}
              <div style={styles.modalHeader}>
                <div>
                  <span style={styles.modalTag}>🧪 Interactive Skill Accelerator</span>
                  <h3 style={styles.modalTitle}>{practiceModal.exercise.topic}</h3>
                </div>
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  {hasSavedProgress && (
                    <button
                      onClick={() => loadSavedProgress(practiceModal.taskKey, practiceModal.exercise)}
                      style={styles.resumeBtn}
                      title="Resume your previous progress"
                    >
                      ↩ Resume
                    </button>
                  )}
                  <button onClick={() => setPracticeModal(null)} style={styles.closeBtn}>✕</button>
                </div>
              </div>

              {/* Milestone info */}
              <p style={{ color: "#94a3b8", fontSize: "0.85rem", margin: "0.5rem 0 0.75rem 0" }}>
                <b>Milestone Task:</b> {practiceModal.taskText}
              </p>

              {/* Dual completion status badges */}
              <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
                <span style={{
                  ...styles.statusBadge,
                  background: taskProgress[practiceModal.taskKey]?.codeDone ? "#22c55e22" : "#ef444415",
                  color: taskProgress[practiceModal.taskKey]?.codeDone ? "#22c55e" : "#ef4444",
                  borderColor: taskProgress[practiceModal.taskKey]?.codeDone ? "#22c55e44" : "#ef444444",
                }}>
                  {taskProgress[practiceModal.taskKey]?.codeDone ? "✅ Code Passed" : "⏳ Code Pending"}
                </span>
                <span style={{
                  ...styles.statusBadge,
                  background: taskProgress[practiceModal.taskKey]?.quizDone ? "#22c55e22" : "#ef444415",
                  color: taskProgress[practiceModal.taskKey]?.quizDone ? "#22c55e" : "#ef4444",
                  borderColor: taskProgress[practiceModal.taskKey]?.quizDone ? "#22c55e44" : "#ef444444",
                }}>
                  {taskProgress[practiceModal.taskKey]?.quizDone ? "✅ Quiz Passed" : "⏳ Quiz Pending"}
                </span>
                <span style={{ color: "#94a3b8", fontSize: "0.75rem", alignSelf: "center" }}>
                  ← Complete both to unlock milestone
                </span>
              </div>

              {/* Tab Switcher */}
              <div style={styles.modalTabs}>
                <button
                  onClick={() => { setActiveModalTab("code"); setSubmissionError(null); setSubmissionSuccess(null); }}
                  style={{
                    ...styles.modalTabBtn,
                    background: activeModalTab === "code" ? "#38bdf8" : "#0f172a",
                    color: activeModalTab === "code" ? "#0f172a" : "#cbd5e1",
                    borderColor: activeModalTab === "code" ? "#38bdf8" : "#334155"
                  }}
                >
                  {taskProgress[practiceModal.taskKey]?.codeDone ? "✅" : "💻"} Hands-On Coding
                </button>
                <button
                  onClick={() => { setActiveModalTab("quiz"); setSubmissionError(null); setSubmissionSuccess(null); }}
                  style={{
                    ...styles.modalTabBtn,
                    background: activeModalTab === "quiz" ? "#38bdf8" : "#0f172a",
                    color: activeModalTab === "quiz" ? "#0f172a" : "#cbd5e1",
                    borderColor: activeModalTab === "quiz" ? "#38bdf8" : "#334155"
                  }}
                >
                  {taskProgress[practiceModal.taskKey]?.quizDone ? "✅" : "🧪"} Concept Quiz
                </button>
              </div>

              {/* ════ TAB 1: CODING PLAYGROUND ════ */}
              {activeModalTab === "code" && (
                <div>
                  {/* Language Selector */}
                  <div style={{ margin: "1rem 0 0.75rem 0", display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span style={{ color: "#94a3b8", fontSize: "0.8rem", fontWeight: 600 }}>Language:</span>
                    {[
                      { key: "java", label: "Java ☕" },
                      { key: "python", label: "Python 🐍" },
                      { key: "cpp", label: "C++ ⚡" },
                      { key: "c", label: "C ⚙️" },
                      { key: "js", label: "JS 🟨" },
                    ].map((lang) => (
                      <button key={lang.key} onClick={() => handleLangChange(lang.key)}
                        style={{ ...styles.langBtn,
                          background: activeLang === lang.key ? "#38bdf822" : "#0f172a",
                          color: activeLang === lang.key ? "#38bdf8" : "#cbd5e1",
                          borderColor: activeLang === lang.key ? "#38bdf8" : "#334155",
                          fontWeight: activeLang === lang.key ? 700 : 500 }}
                      >{lang.label}</button>
                    ))}
                  </div>

                  {/* Reference example */}
                  <div style={styles.codeBox}>
                    <div style={styles.codeHeader}>
                      <span style={{ color: "#22c55e", fontSize: "0.82rem", fontWeight: 700 }}>
                        💡 {practiceModal.exercise.exampleTitle || "Reference Example"} ({activeLang.toUpperCase()})
                      </span>
                    </div>
                    <div style={{ padding: "0.6rem 0.85rem", background: "#0f172a", borderBottom: "1px solid #334155" }}>
                      <p style={{ color: "#cbd5e1", fontSize: "0.82rem", margin: 0 }}>
                        <b>Problem:</b> {practiceModal.exercise.exampleProblem}
                      </p>
                    </div>
                    <pre style={styles.codeSnippet}>
                      {typeof practiceModal.exercise.exampleCode === "object"
                        ? practiceModal.exercise.exampleCode[activeLang] || practiceModal.exercise.exampleCode.java
                        : practiceModal.exercise.exampleCode}
                    </pre>
                  </div>

                  {/* Practice challenge */}
                  <div style={{ marginTop: "1.2rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                      <h4 style={{ color: "#38bdf8", fontSize: "0.95rem", margin: 0 }}>
                        🎯 {practiceModal.exercise.newProblemTitle || "Your Challenge"}
                      </h4>
                      <button onClick={() => setShowHint(!showHint)}
                        style={{ background: "none", border: "none", color: "#f59e0b", fontSize: "0.8rem", cursor: "pointer", fontWeight: 600 }}>
                        {showHint ? "🙈 Hide Hint" : "💡 Show Hint"}
                      </button>
                    </div>

                    <p style={{ color: "#f1f5f9", fontSize: "0.88rem", marginBottom: "0.75rem", lineHeight: 1.4 }}>
                      {practiceModal.exercise.newProblem}
                    </p>

                    {/* Test cases preview */}
                    {practiceModal.exercise.testCases && (
                      <div style={{ marginBottom: "0.75rem" }}>
                        <p style={{ color: "#94a3b8", fontSize: "0.78rem", fontWeight: 700, marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Test Cases:</p>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                          {practiceModal.exercise.testCases.map((tc, ti) => (
                            <div key={ti} style={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "4px", padding: "0.35rem 0.75rem", fontSize: "0.78rem", display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
                              <span style={{ color: "#94a3b8" }}>Input: <code style={{ color: "#f59e0b" }}>{tc.input || "(none)"}</code></span>
                              <span style={{ color: "#94a3b8" }}>Expected: <code style={{ color: "#22c55e" }}>{tc.expectedOutput}</code></span>
                              {testResults && testResults[ti] && (
                                <span style={{ color: testResults[ti].passed ? "#22c55e" : "#ef4444", fontWeight: 700 }}>
                                  {testResults[ti].passed ? "✅ PASS" : `❌ Got: ${testResults[ti].actualOutput}`}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {showHint && (
                      <div style={styles.hintBox}>
                        <p style={{ color: "#f59e0b", fontSize: "0.82rem", margin: 0 }}>
                          <b>💡 Hint:</b> {practiceModal.exercise.solutionHint}
                        </p>
                      </div>
                    )}

                    {/* Code editor */}
                    <div style={{ marginTop: "0.5rem" }}>
                      <label style={{ color: "#94a3b8", fontSize: "0.78rem", display: "block", marginBottom: "0.3rem" }}>
                        Write your {activeLang.toUpperCase()} solution (reads from stdin):
                      </label>
                      <textarea
                        value={userCode}
                        onChange={(e) => { setUserCode(e.target.value); setSubmissionError(null); setSubmissionSuccess(null); setTestResults(null); setCustomRunResult(null); }}
                        style={styles.codeTextarea}
                        rows={9}
                        placeholder={`// Write your ${activeLang.toUpperCase()} code here...\n// Use stdin for input (e.g. Scanner for Java, input() for Python)`}
                        spellCheck={false}
                      />
                    </div>

                    {/* Custom Input Panel */}
                    <div style={{ marginTop: "1rem", background: "#0f172a", border: "1px solid #334155", borderRadius: "8px", overflow: "hidden" }}>
                      <div style={{ background: "#1e293b", padding: "0.4rem 0.85rem", borderBottom: "1px solid #334155", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ color: "#f59e0b", fontSize: "0.8rem", fontWeight: 700 }}>🖊️ Custom Input (stdin)</span>
                        <span style={{ color: "#64748b", fontSize: "0.72rem" }}>Type your own test input and run</span>
                      </div>
                      <textarea
                        value={userInput}
                        onChange={(e) => { setUserInput(e.target.value); setCustomRunResult(null); }}
                        style={{ ...styles.codeTextarea, borderRadius: 0, border: "none", borderBottom: "1px solid #334155", background: "#0a0f1e", color: "#fbbf24", minHeight: "60px", resize: "vertical" }}
                        rows={3}
                        placeholder={'Enter custom stdin here (e.g. "Laptop" or "42")...'}
                        spellCheck={false}
                      />
                      <div style={{ padding: "0.5rem 0.85rem", display: "flex", gap: "0.75rem", alignItems: "center", background: "#0f172a" }}>
                        <button
                          onClick={handleCustomRun}
                          disabled={isCustomRunning}
                          style={{ background: "#f59e0b", color: "#0f172a", border: "none", padding: "0.35rem 1rem", borderRadius: "5px", fontWeight: 700, fontSize: "0.8rem", cursor: isCustomRunning ? "wait" : "pointer", opacity: isCustomRunning ? 0.7 : 1 }}
                        >
                          {isCustomRunning ? "⏳ Running..." : "▶ Run with My Input"}
                        </button>
                        {customRunResult && (
                          <div style={{ flex: 1 }}>
                            {customRunResult.error ? (
                              <pre style={{ color: "#ef4444", fontSize: "0.78rem", margin: 0, fontFamily: "Consolas, Monaco, monospace", whiteSpace: "pre-wrap" }}>
                                ❌ {customRunResult.error}
                              </pre>
                            ) : (
                              <pre style={{ color: "#22c55e", fontSize: "0.78rem", margin: 0, fontFamily: "Consolas, Monaco, monospace", whiteSpace: "pre-wrap" }}>
                                ✅ Output: {customRunResult.output}
                              </pre>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ════ TAB 2: QUIZ ════ */}
              {activeModalTab === "quiz" && (
                <div style={{ marginTop: "1rem" }}>
                  <h4 style={{ color: "#38bdf8", fontSize: "1rem", marginBottom: "0.75rem" }}>
                    ❓ Concept Verification Quiz
                  </h4>
                  <p style={{ color: "#f1f5f9", fontSize: "0.92rem", marginBottom: "1rem", lineHeight: 1.5 }}>
                    {practiceModal.exercise.quiz?.question || `What is the core objective when implementing: "${practiceModal.taskText}"?`}
                  </p>

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {(practiceModal.exercise.quiz?.options || [
                      "Building clean, maintainable, type-safe code following industry standards",
                      "Writing code without error handling",
                      "Hardcoding values in production databases",
                      "Bypassing automated unit testing"
                    ]).map((opt, oIdx) => (
                      <button key={oIdx}
                        onClick={() => { setQuizOption(oIdx); setSubmissionError(null); setSubmissionSuccess(null); }}
                        style={{ ...styles.quizOptionBtn,
                          background: quizOption === oIdx ? "#38bdf822" : "#0f172a",
                          color: quizOption === oIdx ? "#38bdf8" : "#cbd5e1",
                          borderColor: quizOption === oIdx ? "#38bdf8" : "#334155"
                        }}
                      >
                        <span style={{ fontWeight: 700, marginRight: "0.5rem" }}>{String.fromCharCode(65 + oIdx)}.</span> {opt}
                      </button>
                    ))}
                  </div>

                  {taskProgress[practiceModal.taskKey]?.quizDone && practiceModal.exercise.quiz?.explanation && (
                    <div style={{ background: "#22c55e15", border: "1px solid #22c55e44", borderRadius: "6px", padding: "0.75rem", marginTop: "1rem" }}>
                      <p style={{ color: "#22c55e", fontSize: "0.82rem", margin: 0 }}>
                        <b>📖 Explanation:</b> {practiceModal.exercise.quiz.explanation}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Error / Success feedback */}
              {submissionError && (
                <div style={styles.quizErrorBox}>
                  <p style={{ color: "#ef4444", fontSize: "0.85rem", fontWeight: 600, margin: 0 }}>{submissionError}</p>
                </div>
              )}
              {submissionSuccess && (
                <div style={{ background: "#22c55e15", border: "1px solid #22c55e44", padding: "0.75rem", borderRadius: "6px", marginTop: "0.75rem" }}>
                  <p style={{ color: "#22c55e", fontSize: "0.85rem", fontWeight: 600, margin: 0 }}>{submissionSuccess}</p>
                </div>
              )}

              {/* Modal footer actions */}
              <div style={styles.modalFooter}>
                <button onClick={() => setPracticeModal(null)} style={styles.cancelBtn}>Close</button>
                {activeModalTab === "code" && !taskProgress[practiceModal.taskKey]?.codeDone && (
                  <button
                    onClick={handleRunCode}
                    disabled={isExecuting}
                    style={{ ...styles.submitBtn, opacity: isExecuting ? 0.6 : 1, cursor: isExecuting ? "wait" : "pointer", background: "#38bdf8", color: "#0f172a" }}
                  >
                    {isExecuting ? "⏳ Running..." : "▶ Run & Verify Code"}
                  </button>
                )}
                {activeModalTab === "quiz" && !taskProgress[practiceModal.taskKey]?.quizDone && (
                  <button onClick={handleQuizSubmit} style={styles.submitBtn}>
                    ✓ Submit Quiz Answer
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page:          { background: "#0f172a", minHeight: "calc(100vh - 64px)", padding: "2rem 1rem" },
  container:     { maxWidth: "980px", margin: "0 auto" },
  topNav:        { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" },
  backBtn:       { background: "#1e293b", color: "#38bdf8", border: "1px solid #334155", padding: "0.4rem 1rem", borderRadius: "6px", cursor: "pointer", fontWeight: 600 },
  headerTag:     { background: "#38bdf822", color: "#38bdf8", padding: "0.2rem 0.75rem", borderRadius: "999px", fontSize: "0.8rem", fontWeight: 600 },
  title:         { color: "#f1f5f9", fontSize: "1.8rem", marginBottom: "0.4rem" },
  subtitle:      { color: "#94a3b8", fontSize: "0.95rem", marginBottom: "1.5rem", lineHeight: 1.5 },
  card:          { background: "#1e293b", borderRadius: "12px", padding: "1.5rem", marginBottom: "1.5rem" },
  cardLabel:     { color: "#94a3b8", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.6rem" },
  roleGrid:      { display: "flex", gap: "0.6rem", flexWrap: "wrap" },
  roleBtn:       { padding: "0.5rem 1.1rem", borderRadius: "8px", border: "1px solid", cursor: "pointer", fontWeight: 600, fontSize: "0.88rem", transition: "all 0.2s" },
  phaseTabs:     { display: "flex", gap: "1rem", borderBottom: "1px solid #334155", marginBottom: "1.5rem", flexWrap: "wrap" },
  phaseBtn:      { background: "none", border: "none", padding: "0.75rem 0.5rem", cursor: "pointer", fontWeight: 600, fontSize: "0.95rem", transition: "all 0.2s" },
  phaseHeader:   { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap", borderBottom: "1px solid #334155", paddingBottom: "1rem" },
  phaseTitle:    { color: "#f1f5f9", fontSize: "1.2rem", marginBottom: "0.3rem" },
  progressBox:   { minWidth: "160px" },
  progressTrack: { width: "160px", height: "8px", background: "#0f172a", borderRadius: "4px", overflow: "hidden" },
  progressFill:  { height: "100%", background: "#22c55e", transition: "width 0.4s" },
  sectionLabel:  { color: "#f1f5f9", fontWeight: 600, fontSize: "0.92rem", marginBottom: "0.6rem" },
  weekGrid:      { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" },
  weekCard:      { background: "#0f172a", borderRadius: "8px", padding: "1rem", border: "1px solid #334155" },
  weekHeader:    { display: "flex", flexDirection: "column", gap: "0.2rem", marginBottom: "0.75rem" },
  weekBadge:     { background: "#38bdf822", color: "#38bdf8", fontSize: "0.75rem", fontWeight: 700, padding: "0.1rem 0.4rem", borderRadius: "4px", width: "fit-content" },
  weekGoal:      { color: "#f1f5f9", fontWeight: 600, fontSize: "0.9rem" },
  taskCard:      { display: "flex", flexDirection: "column", gap: "0.5rem", padding: "0.65rem 0.75rem", background: "#1e293b", borderRadius: "6px", border: "1px solid #334155" },
  taskTopRow:   { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" },
  taskItem:      { display: "flex", gap: "0.5rem", alignItems: "flex-start", cursor: "pointer", fontSize: "0.85rem", lineHeight: 1.4 },
  checkbox:      { marginTop: "3px", cursor: "pointer", accentColor: "#38bdf8", flexShrink: 0 },
  taskActionRow:{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.2rem" },
  verifyBtn:    { background: "#38bdf815", color: "#38bdf8", border: "1px solid #38bdf833", padding: "0.2rem 0.65rem", borderRadius: "4px", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer" },
  verifiedBadge:{ background: "#22c55e22", color: "#22c55e", border: "1px solid #22c55e44", padding: "0.15rem 0.5rem", borderRadius: "999px", fontSize: "0.72rem", fontWeight: 700, flexShrink: 0 },
  learnBadge:    { display: "inline-flex", alignItems: "center", width: "fit-content", padding: "0.2rem 0.65rem", borderRadius: "4px", fontSize: "0.75rem", fontWeight: 600, textDecoration: "none", border: "1px solid", transition: "all 0.2s" },
  footerGrid:    { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem", marginTop: "1.5rem" },
  deliverableBox:{ background: "#22c55e10", border: "1px solid #22c55e44", padding: "1rem", borderRadius: "8px" },
  pitfallBox:    { background: "#f59e0b10", border: "1px solid #f59e0b44", padding: "1rem", borderRadius: "8px" },
  modalOverlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(15, 23, 42, 0.85)", backdropFilter: "blur(6px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000, padding: "1rem" },
  modalContent: { background: "#1e293b", borderRadius: "12px", border: "1px solid #334155", maxWidth: "680px", width: "100%", maxHeight: "90vh", overflowY: "auto", padding: "1.5rem", boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)" },
  modalHeader:  { display: "flex", justifyContent: "space-between", alignItems: "flex-start" },
  modalTag:     { background: "#38bdf822", color: "#38bdf8", padding: "0.15rem 0.6rem", borderRadius: "4px", fontSize: "0.75rem", fontWeight: 700 },
  modalTitle:   { color: "#f1f5f9", fontSize: "1.2rem", margin: "0.3rem 0 0 0" },
  closeBtn:     { background: "none", border: "none", color: "#94a3b8", fontSize: "1.2rem", cursor: "pointer" },
  modalTabs:    { display: "flex", gap: "0.5rem", borderBottom: "1px solid #334155", paddingBottom: "0.75rem" },
  modalTabBtn:  { padding: "0.45rem 0.9rem", borderRadius: "6px", border: "1px solid", cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", transition: "all 0.2s" },
  langBtn:      { padding: "0.25rem 0.65rem", borderRadius: "4px", border: "1px solid", cursor: "pointer", fontSize: "0.78rem", transition: "all 0.2s" },
  codeBox:      { background: "#0f172a", borderRadius: "8px", border: "1px solid #334155", overflow: "hidden" },
  codeHeader:   { background: "#1e293b", padding: "0.4rem 0.85rem", borderBottom: "1px solid #334155" },
  codeSnippet:  { padding: "0.85rem", margin: 0, color: "#38bdf8", fontFamily: "Consolas, Monaco, monospace", fontSize: "0.82rem", lineHeight: 1.5, overflowX: "auto" },
  hintBox:      { background: "#f59e0b15", border: "1px solid #f59e0b44", padding: "0.75rem", borderRadius: "6px", marginBottom: "0.75rem" },
  codeTextarea: { width: "100%", background: "#0f172a", color: "#38bdf8", border: "1px solid #334155", borderRadius: "8px", padding: "0.85rem", fontFamily: "Consolas, Monaco, monospace", fontSize: "0.85rem", lineHeight: 1.5, resize: "vertical", outline: "none", boxSizing: "border-box" },
  quizOptionBtn:{ display: "flex", alignItems: "center", padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid", cursor: "pointer", textAlign: "left", fontSize: "0.88rem", transition: "all 0.2s" },
  quizErrorBox: { background: "#ef444415", border: "1px solid #ef444444", padding: "0.75rem", borderRadius: "6px", marginTop: "1rem", marginBottom: "0.5rem" },
  modalFooter:  { display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1.2rem" },
  cancelBtn:    { background: "#0f172a", color: "#cbd5e1", border: "1px solid #334155", padding: "0.5rem 1.2rem", borderRadius: "6px", cursor: "pointer" },
  submitBtn:    { background: "#22c55e", color: "#0f172a", border: "none", padding: "0.5rem 1.2rem", borderRadius: "6px", cursor: "pointer", fontWeight: 700 },
  resumeBtn:    { background: "#f59e0b22", color: "#f59e0b", border: "1px solid #f59e0b55", padding: "0.3rem 0.8rem", borderRadius: "6px", cursor: "pointer", fontWeight: 700, fontSize: "0.8rem" },
  statusBadge:  { padding: "0.2rem 0.65rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700, border: "1px solid" },
};
