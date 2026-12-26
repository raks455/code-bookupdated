import type { LIBRARY } from "./seed-library.js";

/* The current syllabuses, and what to read for each subject. Applied to a database once.
   BSc CSIT: "New course (2079)", https://cdcsit.tu.edu.np/downloads
   BITM: Faculty of Management, admission batch 2025 onwards, https://www.fomecd.edu.np/syllabuses/ */

type Key = keyof typeof LIBRARY;

/** Course codes of the 2079 syllabus, by subject id. */
export const CSIT_CODES: Record<string, string> = {
  "csit-s1-introduction-to-information-technology": "CSC114", "csit-s1-c-programming": "CSC115", "csit-s1-digital-logic": "CSC116", "csit-s1-mathematics-i": "MTH117", "csit-s1-physics": "PHY118",
  "csit-s2-discrete-structure": "CSC165", "csit-s2-object-oriented-programming": "CSC166", "csit-s2-microprocessor": "CSC167", "csit-s2-mathematics-ii": "MTH168", "csit-s2-statistics-i": "STA169",
  "csit-s3-data-structures-and-algorithms": "CSC211", "csit-s3-numerical-method": "CSC212", "csit-s3-computer-architecture": "CSC213", "csit-s3-computer-graphics": "CSC214", "csit-s3-statistics-ii": "STA215",
  "csit-s4-theory-of-computation": "CSC262", "csit-s4-computer-networks": "CSC263", "csit-s4-operating-systems": "CSC264", "csit-s4-database-management-system": "CSC265", "csit-s4-artificial-intelligence": "CSC266",
  "csit-s5-design-and-analysis-of-algorithms": "CSC325", "csit-s5-system-analysis-and-design": "CSC326", "csit-s5-cryptography": "CSC327", "csit-s5-simulation-and-modeling": "CSC328", "csit-s5-web-technology": "CSC329",
  "csit-s5-multimedia-computing": "CSC330", "csit-s5-wireless-networking": "CSC331", "csit-s5-image-processing": "CSC332", "csit-s5-knowledge-management": "CSC333", "csit-s5-society-and-ethics-in-information-technology": "CSC334", "csit-s5-microprocessor-based-design": "CSC335",
  "csit-s6-software-engineering": "CSC375", "csit-s6-compiler-design-and-construction": "CSC376", "csit-s6-e-governance": "CSC377", "csit-s6-net-centric-computing": "CSC378", "csit-s6-technical-writing": "CSC379",
  "csit-s6-applied-logic": "CSC380", "csit-s6-e-commerce": "CSC381", "csit-s6-automation-and-robotics": "CSC382", "csit-s6-neural-networks": "CSC383", "csit-s6-computer-hardware-design": "CSC384", "csit-s6-cognitive-science": "CSC385",
  "csit-s7-advanced-java-programming": "CSC419", "csit-s7-data-warehousing-and-data-mining": "CSC420", "csit-s7-principles-of-management": "MGT421", "csit-s7-project-work": "CSC422",
  "csit-s7-information-retrieval": "CSC423", "csit-s7-database-administration": "CSC424", "csit-s7-software-project-management": "CSC425", "csit-s7-network-security": "CSC426", "csit-s7-digital-system-design": "CSC427", "csit-s7-international-marketing": "MGT428",
  "csit-s8-advanced-database": "CSC475", "csit-s8-internship": "CSC476", "csit-s8-advanced-networking-with-ipv6": "CSC477", "csit-s8-distributed-networking": "CSC478", "csit-s8-game-technology": "CSC479", "csit-s8-distributed-and-object-oriented-database": "CSC480",
  "csit-s8-introduction-to-cloud-computing": "CSC481", "csit-s8-geographical-information-system": "CSC482", "csit-s8-decision-support-system-and-expert-system": "CSC483", "csit-s8-mobile-application-development": "CSC484", "csit-s8-real-time-systems": "CSC485",
  "csit-s7-network-and-system-administration": "CSC486", "csit-s8-embedded-systems-programming": "CSC487", "csit-s8-international-business-management": "MGT488",
};

/** `like` names an older subject whose note links also fit this one. */
type BitmSubject = [code: string, name: string, book?: string | null, like?: string | null, elective?: "elective"];
const E = "elective";
export const BITM: BitmSubject[][] = [
  [["ITM101", "Introduction to Computing and Information Technology", "computers", "bim-s1-foundation-of-information-technology"], ["ITM102", "Structured Programming in C", "c", "bim-s1-c-programming"], ["ENG103", "English I"], ["MGT103", "Foundation of Business Management", null, "bim-s1-foundation-of-business-management"], ["MTH103", "Basic Mathematics"]],
  [["ITM151", "Digital Logic", "digital", "bim-s2-digital-logic"], ["ITM152", "Object Oriented Programming in Java", "java", "bim-s2-object-oriented-programming-with-java"], ["ITM153", "Discrete Structure", "discrete", "bim-s2-discrete-structures"], ["ENG153", "Business Communications"], ["MGT153", "Organizational Behavior and Human Resource Management", null, "bim-s2-organization-behavior-and-human-resource-management"]],
  [["ITM201", "Microprocessor and Computer Architecture", "micro", "bim-s3-microprocessor-and-computer-architecture"], ["ITM202", "Web Programming I", "web", "bim-s3-web-technology-i"], ["ITM203", "Database Management System", "dbms", "bim-s4-database-management-system"], ["ACC205", "Financial Accounting and Analysis", null, "bim-s3-financial-accounting"], ["STT204", "Business Statistics"]],
  [["ITM251", "Web Programming II", "web"], ["ITM252", "Data Structure and Algorithms", "dsa", "bim-s3-data-structures-and-algorithms"], ["ITM253", "Computer Networking", "network", "bim-s4-business-data-communication-and-networking"], ["ITM254", "Programming with Python"], ["ECO253", "Economics for Business", null, "bim-s4-economics-for-business"], ["ACC253", "Cost and Management Accounting", null, "bim-s4-cost-and-management-accounting"]],
  [["ITM301", "Operating System", "os", "bim-s4-operating-system"], ["ITM302", "Information System for Business Management", null, "bim-s6-business-information-systems"], ["ITM303", "Artificial Intelligence", "ai", "bim-s5-artificial-intelligence"], ["ITM304", "Cyber Security", "crypto", "bim-s5-information-security"], ["MKT303", "Fundamentals of Marketing", null, "bim-s5-fundamentals-of-marketing"]],
  [["ITM351", "Data Warehousing and Mining", "datamining", "csit-s7-data-warehousing-and-data-mining"], ["ITM352", "Software Engineering and System Analysis", "se", "bim-s5-software-design-and-development"], ["ITM353", "IT Innovation and Entrepreneurship", null, "bim-s8-it-entrepreneurship-and-management"], ["FIN353", "Fundamentals of Corporate Finance", null, "bim-s6-fundamentals-of-corporate-finance"], ["MGT353", "Business Environment", null, "bim-s6-business-environment"], ["RCH353", "Business Research Methods"]],
  [["SOC403", "Sociology for Business Management", null, "bim-s7-sociology-for-business-management"], ["MGT403", "Operations Management", null, "bim-s7-operations-management"], ["MGT404", "Strategic Management"], ["ITM448", "Project"],
    ["ITE441", "Financial Technology", null, null, E], ["ITE442", "System and Network Administration", "sysadmin", "csit-s7-network-and-system-administration", E], ["ITE443", "Foundation of Data Science", null, null, E], ["ITE444", "Software Project Management", "project", "csit-s7-software-project-management", E], ["ITE445", "Mobile Programming", "mobile", "csit-s8-mobile-application-development", E]],
  [["ITM451", "Business Data Analytics", null, "bim-s8-business-intelligence"], ["ITM452", "Cloud Computing", "cloud", "csit-s8-introduction-to-cloud-computing"], ["ITM453", "E-Commerce and Digital Marketing", "ecommerce", "bim-s7-e-commerce-and-internet-marketing"], ["ITM498", "Internship"],
    ["ITE491", "Advanced Networking", null, "bim-s8-advanced-networking-with-ipv6", E], ["ITE492", "Database Administration", "dba", "csit-s7-database-administration", E], ["ITE493", "Machine Learning", null, null, E], ["ITE494", "Security Management", "netsec", null, E], ["ITE495", "Digital Governance", "egov", "csit-s6-e-governance", E]],
];

/** The listed textbooks that can now be read here, by reading. */
export const TEXTBOOKS: Partial<Record<Key, string>> = {
  "discrete-mathematics-levin": "discrete",
  "data-structures-shaffer": "dsa",
  "principles-management": "management",
  "international-business": "intlBusiness",
};

/** What to read here for each subject. A subject without a textbook gets the first open book as its textbook. */
export const READINGS: [reading: Key, subjects: string[]][] = [
  ["calculus-volume-1", ["csit-s1-mathematics-i", "bim-s1-basic-mathematics"]],
  ["calculus-volume-2", ["csit-s1-mathematics-i"]],
  ["calculus-volume-3", ["csit-s1-mathematics-i"]],
  ["college-algebra-2e", ["bitm-s1-basic-mathematics", "bim-s1-basic-mathematics"]],
  ["university-physics-volume-1", ["csit-s1-physics"]],
  ["university-physics-volume-2", ["csit-s1-physics"]],
  ["university-physics-volume-3", ["csit-s1-physics"]],
  ["introduction-computer-science", ["csit-s1-introduction-to-information-technology", "bitm-s1-introduction-to-computing-and-information-technology", "bim-s1-foundation-of-information-technology"]],
  ["information-technology", ["csit-s1-introduction-to-information-technology", "bitm-s1-introduction-to-computing-and-information-technology", "bim-s1-foundation-of-information-technology"]],
  ["workplace-software-skills", ["bitm-s1-introduction-to-computing-and-information-technology", "bim-s1-foundation-of-information-technology"]],
  ["c-programming", ["csit-s1-c-programming", "bitm-s1-structured-programming-in-c", "bim-s1-c-programming"]],
  ["digital-circuits-kuphaldt", ["csit-s1-digital-logic", "csit-s7-digital-system-design", "bitm-s2-digital-logic", "bim-s2-digital-logic"]],
  ["writing-guide", ["bitm-s1-english-i", "bim-s1-english-i", "csit-s6-technical-writing"]],
  ["introduction-business-2e", ["bitm-s1-foundation-of-business-management", "bim-s1-foundation-of-business-management", "bitm-s6-business-environment", "bim-s6-business-environment"]],
  ["principles-management", ["bitm-s1-foundation-of-business-management", "bim-s1-foundation-of-business-management", "bitm-s7-strategic-management", "bim-s7-strategic-management"]],
  ["discrete-mathematics-levin", ["csit-s2-discrete-structure", "bitm-s2-discrete-structure", "bim-s2-discrete-structures"]],
  ["cpp", ["csit-s2-object-oriented-programming"]],
  ["pc-assembly-carter", ["csit-s2-microprocessor", "bitm-s3-microprocessor-and-computer-architecture", "bim-s3-microprocessor-and-computer-architecture"]],
  ["introductory-statistics-2e", ["csit-s2-statistics-i"]],
  ["probability-readings", ["csit-s2-statistics-i"]],
  ["statistics-readings", ["csit-s3-statistics-ii"]],
  ["introductory-business-statistics-2e", ["bitm-s3-business-statistics", "bim-s3-business-statistics"]],
  ["statistical-thinking", ["csit-s3-statistics-ii", "bitm-s3-business-statistics", "bim-s3-business-statistics"]],
  ["organizational-behavior", ["bitm-s2-organizational-behavior-and-human-resource-management", "bim-s2-organization-behavior-and-human-resource-management"]],
  ["management-communication", ["bitm-s2-business-communications", "bim-s2-business-communications", "csit-s6-technical-writing"]],
  ["think-java", ["bitm-s2-object-oriented-programming-in-java", "bim-s2-object-oriented-programming-with-java", "csit-s7-advanced-java-programming"]],
  ["java", ["bitm-s2-object-oriented-programming-in-java", "bim-s2-object-oriented-programming-with-java"]],
  ["data-structures-shaffer", ["csit-s3-data-structures-and-algorithms", "bitm-s4-data-structure-and-algorithms", "bim-s3-data-structures-and-algorithms"]],
  ["open-data-structures-python", ["csit-s3-data-structures-and-algorithms", "bitm-s4-data-structure-and-algorithms", "bim-s3-data-structures-and-algorithms"]],
  ["algorithms", ["csit-s3-data-structures-and-algorithms", "csit-s5-design-and-analysis-of-algorithms", "bitm-s4-data-structure-and-algorithms"]],
  ["algorithms-erickson", ["csit-s5-design-and-analysis-of-algorithms"]],
  ["numerical-analysis", ["csit-s3-numerical-method"]],
  ["computer-architecture", ["csit-s3-computer-architecture", "bitm-s3-microprocessor-and-computer-architecture", "bim-s3-microprocessor-and-computer-architecture"]],
  ["computer-graphics-eck", ["csit-s3-computer-graphics"]],
  ["theory-of-computation-maheshwari-smid", ["csit-s4-theory-of-computation"]],
  ["theory-of-computation", ["csit-s4-theory-of-computation"]],
  ["computer-networks-dordal", ["csit-s4-computer-networks", "csit-s8-advanced-networking-with-ipv6", "bitm-s4-computer-networking", "bitm-s8-advanced-networking", "bim-s4-business-data-communication-and-networking", "bim-s8-advanced-networking-with-ipv6"]],
  ["data-networks", ["csit-s4-computer-networks", "bitm-s4-computer-networking", "bim-s4-business-data-communication-and-networking"]],
  ["think-os", ["csit-s4-operating-systems", "bitm-s5-operating-system", "bim-s4-operating-system"]],
  ["operating-systems", ["csit-s4-operating-systems", "bitm-s5-operating-system", "bim-s4-operating-system"]],
  ["database-systems", ["csit-s4-database-management-system", "csit-s8-advanced-database", "bitm-s3-database-management-system", "bim-s4-database-management-system"]],
  ["artificial-intelligence", ["csit-s4-artificial-intelligence", "bitm-s5-artificial-intelligence", "bim-s5-artificial-intelligence"]],
  ["systems-integration", ["csit-s5-system-analysis-and-design", "bitm-s6-software-engineering-and-system-analysis", "bim-s5-software-design-and-development"]],
  ["cryptography", ["csit-s5-cryptography", "bim-s5-information-security"]],
  ["eloquent-javascript", ["csit-s5-web-technology", "bitm-s3-web-programming-i", "bitm-s4-web-programming-ii", "bim-s3-web-technology-i", "bim-s4-web-technology-ii"]],
  ["digital-communications", ["csit-s5-wireless-networking"]],
  ["software-engineering", ["csit-s6-software-engineering", "bitm-s6-software-engineering-and-system-analysis", "bim-s5-software-design-and-development"]],
  ["software-engineering-concepts", ["csit-s6-software-engineering", "csit-s7-software-project-management", "bitm-s7-software-project-management"]],
  ["compilers", ["csit-s6-compiler-design-and-construction"]],
  ["logic", ["csit-s6-applied-logic"]],
  ["robotics", ["csit-s6-automation-and-robotics"]],
  ["neural-networks", ["csit-s6-neural-networks"]],
  ["data-mining", ["csit-s7-data-warehousing-and-data-mining", "bitm-s6-data-warehousing-and-mining", "bim-s8-business-intelligence"]],
  ["computer-security", ["csit-s7-network-security", "bitm-s5-cyber-security", "bitm-s8-security-management", "bim-s5-information-security", "bim-s6-it-ethics-and-cybersecurity"]],
  ["distributed-algorithms", ["csit-s8-distributed-networking", "bim-s8-distributed-networking"]],
  ["gis", ["csit-s8-geographical-information-system"]],
  ["international-business", ["csit-s8-international-business-management"]],
  ["principles-financial-accounting", ["bitm-s3-financial-accounting-and-analysis", "bim-s3-financial-accounting"]],
  ["accounting", ["bitm-s3-financial-accounting-and-analysis", "bim-s3-financial-accounting"]],
  ["introduction-python-programming", ["bitm-s4-programming-with-python", "bim-s5-programming-with-python"]],
  ["think-python", ["bitm-s4-programming-with-python", "bim-s5-programming-with-python"]],
  ["principles-economics-3e", ["bitm-s4-economics-for-business", "bim-s4-economics-for-business"]],
  ["principles-managerial-accounting", ["bitm-s4-cost-and-management-accounting", "bim-s4-cost-and-management-accounting"]],
  ["management-accounting", ["bitm-s4-cost-and-management-accounting", "bim-s4-cost-and-management-accounting"]],
  ["foundations-information-systems", ["bitm-s5-information-system-for-business-management", "bim-s6-business-information-systems"]],
  ["principles-marketing", ["bitm-s5-fundamentals-of-marketing", "bim-s5-fundamentals-of-marketing"]],
  ["entrepreneurship", ["bitm-s6-it-innovation-and-entrepreneurship", "bim-s8-it-entrepreneurship-and-management"]],
  ["principles-finance-2e", ["bitm-s6-fundamentals-of-corporate-finance", "bim-s6-fundamentals-of-corporate-finance"]],
  ["business-ethics", ["bitm-s6-business-environment", "bim-s6-business-environment"]],
  ["introduction-sociology-3e", ["bitm-s7-sociology-for-business-management", "bim-s7-sociology-for-business-management"]],
  ["operations-management", ["bitm-s7-operations-management", "bim-s7-operations-management"]],
  ["principles-data-science", ["bitm-s7-foundation-of-data-science", "bitm-s8-business-data-analytics", "bitm-s8-machine-learning", "bim-s8-business-intelligence"]],
];
