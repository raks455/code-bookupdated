/* Books and notes students can read on this site. Each file is openly licensed: its author
   allows free copies, or it comes from MIT OpenCourseWare. The files are in
   client/public/library, except the OpenStax books, which load from openstax.org because
   they are large. Parts of MIT notes marked as someone else's copyright were left out. */
interface Reading {
  title: string;
  author: string;
  /** The PDF: a file in client/public/library, or a full address. */
  url: string;
  licence: string;
  /** Where the original lives. */
  source: string;
}

const mit = (file: string, course: string, title: string, author: string): Reading => ({
  title, author: `${author}, MIT OpenCourseWare`, url: `/library/${file}.pdf`, licence: "CC BY-NC-SA 4.0", source: `https://ocw.mit.edu/courses/${course}/`,
});
const open = (file: string, title: string, author: string, licence: string, source: string): Reading => ({ title, author, url: `/library/${file}.pdf`, licence, source });
const openStax = (page: string, file: string, title: string, author: string): Reading => ({
  title, author: `${author}, OpenStax`, url: `https://assets.openstax.org/oscms-prodcms/media/documents/${file}`, licence: "CC BY-NC-SA 4.0", source: `https://openstax.org/details/books/${page}`,
});

export const LIBRARY = {
  "algorithms": mit("algorithms", "6-006-introduction-to-algorithms-spring-2020", "Introduction to Algorithms: MIT lecture notes", "Erik Demaine, Jason Ku, Justin Solomon"),
  "theory-of-computation": mit("theory-of-computation", "18-404j-theory-of-computation-fall-2020", "Theory of Computation: MIT lecture notes", "Michael Sipser"),
  "numerical-analysis": mit("numerical-analysis", "18-330-introduction-to-numerical-analysis-spring-2012", "Introduction to Numerical Analysis: MIT lecture notes", "Laurent Demanet"),
  "computer-architecture": mit("computer-architecture", "6-823-computer-system-architecture-fall-2005", "Computer System Architecture: MIT lecture notes", "Joel Emer, Krste Asanovic, Arvind"),
  "artificial-intelligence": mit("artificial-intelligence", "6-825-techniques-in-artificial-intelligence-sma-5504-fall-2002", "Techniques in Artificial Intelligence: MIT lecture notes", "Tomás Lozano-Pérez, Leslie Kaelbling"),
  "database-systems": mit("database-systems", "6-830-database-systems-fall-2010", "Database Systems: MIT lecture notes", "Samuel Madden, Robert Morris, Michael Stonebraker, Carlo Curino"),
  "operating-systems": mit("operating-systems", "6-828-operating-system-engineering-fall-2012", "Operating System Engineering: MIT lecture notes", "Frans Kaashoek"),
  "data-networks": mit("data-networks", "6-263j-data-communication-networks-fall-2002", "Data Communication Networks: MIT lecture notes", "Dimitri Bertsekas, Eytan Modiano"),
  "compilers": mit("compilers", "6-035-computer-language-engineering-spring-2010", "Computer Language Engineering: MIT lecture notes", "Saman Amarasinghe, Martin Rinard"),
  "cryptography": mit("cryptography", "6-857-network-and-computer-security-spring-2014", "Network and Computer Security: MIT lecture notes", "Ronald Rivest"),
  "computer-security": mit("computer-security", "6-858-computer-systems-security-fall-2014", "Computer Systems Security: MIT lecture notes", "Nickolai Zeldovich"),
  "cpp": mit("cpp", "6-096-introduction-to-c-january-iap-2011", "Introduction to C++: MIT lecture notes", "Jesse Dunietz, Geza Kovacs, John Marrero"),
  "c-programming": mit("c-programming", "6-087-practical-programming-in-c-january-iap-2010", "Practical Programming in C: MIT lecture notes", "Daniel Weller, Sharat Chikkerur"),
  "java": mit("java", "6-092-introduction-to-programming-in-java-january-iap-2010", "Introduction to Programming in Java: MIT lecture notes", "Evan Jones, Adam Marcus, Eugene Wu"),
  "data-mining": mit("data-mining", "15-062-data-mining-spring-2003", "Data Mining: MIT lecture notes", "Nitin Patel"),
  "accounting": mit("accounting", "15-501-introduction-to-financial-and-managerial-accounting-spring-2004", "Introduction to Financial and Managerial Accounting: MIT lecture notes", "Sugata Roychowdhury"),
  "management-accounting": mit("management-accounting", "15-963-management-accounting-and-control-spring-2007", "Management Accounting and Control: MIT lecture notes", "Mozaffar Khan"),
  "neural-networks": mit("neural-networks", "9-641j-introduction-to-neural-networks-spring-2005", "Introduction to Neural Networks: MIT lecture notes", "Sebastian Seung"),
  "robotics": mit("robotics", "2-12-introduction-to-robotics-fall-2005", "Introduction to Robotics: MIT lecture notes", "Harry Asada, John Leonard"),
  "logic": mit("logic", "24-241-logic-i-fall-2009", "Logic I: MIT lecture notes", "Ephraim Glick"),
  "software-engineering": mit("software-engineering", "6-170-laboratory-in-software-engineering-fall-2005", "Laboratory in Software Engineering: MIT lecture notes", "Daniel Jackson, Srini Devadas"),
  "software-engineering-concepts": mit("software-engineering-concepts", "16-355j-software-engineering-concepts-fall-2005", "Software Engineering Concepts: MIT lecture notes", "Nancy Leveson"),
  "operations-management": mit("operations-management", "15-760a-operations-management-spring-2002", "Operations Management: MIT lecture notes", "Charles H. Fine"),
  "information-technology": mit("information-technology", "15-561-information-technology-essentials-spring-2005", "Information Technology Essentials: MIT lecture notes", "Thomas Malone"),
  "gis": mit("gis", "11-520-a-workshop-on-geographic-information-systems-fall-2005", "A Workshop on Geographic Information Systems: MIT lecture notes", "Joseph Ferreira"),
  "digital-communications": mit("digital-communications", "6-450-principles-of-digital-communications-i-fall-2006", "Principles of Digital Communications I: MIT lecture notes", "Lizhong Zheng, Robert Gallager"),
  "systems-integration": mit("systems-integration", "1-264j-database-internet-and-systems-integration-technologies-fall-2013", "Database, Internet, and Systems Integration Technologies: MIT lecture notes", "George Kocur"),
  "statistical-thinking": mit("statistical-thinking", "15-075j-statistical-thinking-and-data-analysis-fall-2011", "Statistical Thinking and Data Analysis: MIT lecture notes", "Cynthia Rudin, Allison Chang, Dimitrios Bisias"),
  "distributed-algorithms": mit("distributed-algorithms", "6-852j-distributed-algorithms-fall-2009", "Distributed Algorithms: MIT lecture notes", "Nancy Lynch"),
  "management-communication": mit("management-communication", "15-279-management-communication-for-undergraduates-fall-2012", "Management Communication for Undergraduates: MIT lecture notes", "Lori Breslow, Terence Heagney"),
  "probability-readings": mit("probability-readings", "18-05-introduction-to-probability-and-statistics-spring-2022", "Probability: MIT course readings", "Jeremy Orloff, Jennifer French Kamrin"),
  "statistics-readings": mit("statistics-readings", "18-05-introduction-to-probability-and-statistics-spring-2022", "Statistics: MIT course readings", "Jeremy Orloff, Jennifer French Kamrin"),
  "discrete-mathematics-levin": open("discrete-mathematics-levin", "Discrete Mathematics: An Open Introduction", "Oscar Levin", "CC BY-SA 4.0", "https://discrete.openmathbooks.org/"),
  "algorithms-erickson": open("algorithms-erickson", "Algorithms", "Jeff Erickson", "CC BY 4.0", "https://jeffe.cs.illinois.edu/teaching/algorithms/"),
  "data-structures-shaffer": open("data-structures-shaffer", "Data Structures & Algorithm Analysis in C++", "Clifford A. Shaffer", "Free for education", "https://people.cs.vt.edu/~shaffer/Book/"),
  "open-data-structures-python": open("open-data-structures-python", "Open Data Structures (in pseudocode)", "Pat Morin", "CC BY 2.5 CA", "https://opendatastructures.org/"),
  "think-python": open("think-python", "Think Python", "Allen B. Downey", "CC BY-NC 3.0", "https://greenteapress.com/wp/think-python-2e/"),
  "think-java": open("think-java", "Think Java", "Allen B. Downey & Chris Mayfield", "CC BY-NC-SA 4.0", "https://greenteapress.com/wp/think-java-2e/"),
  "think-os": open("think-os", "Think OS", "Allen B. Downey", "CC BY-NC 3.0", "https://greenteapress.com/wp/think-os/"),
  "computer-graphics-eck": open("computer-graphics-eck", "Introduction to Computer Graphics", "David J. Eck", "CC BY-NC-SA 4.0", "https://math.hws.edu/graphicsbook/"),
  "theory-of-computation-maheshwari-smid": open("theory-of-computation-maheshwari-smid", "Introduction to Theory of Computation", "Anil Maheshwari & Michiel Smid", "CC BY-SA 4.0", "https://cglab.ca/~michiel/TheoryOfComputation/"),
  "eloquent-javascript": open("eloquent-javascript", "Eloquent JavaScript", "Marijn Haverbeke", "CC BY-NC 3.0", "https://eloquentjavascript.net/"),
  "computer-networks-dordal": open("computer-networks-dordal", "An Introduction to Computer Networks", "Peter L. Dordal", "CC BY-NC-ND 3.0", "https://intronetworks.cs.luc.edu/"),
  "digital-circuits-kuphaldt": open("digital-circuits-kuphaldt", "Lessons in Electric Circuits: Digital", "Tony R. Kuphaldt", "CC BY 4.0", "https://www.ibiblio.org/kuphaldt/electricCircuits/"),
  "pc-assembly-carter": open("pc-assembly-carter", "PC Assembly Language", "Paul A. Carter", "CC BY-NC-SA 4.0", "https://pacman128.github.io/pcasm/"),
  "international-business": open("international-business", "International Business", "Saylor Foundation", "CC BY-NC-SA 3.0", "https://saylordotorg.github.io/text_international-business/"),
  "introduction-python-programming": openStax("introduction-python-programming", "Introduction_to_Python_Programming-WEB.pdf", "Introduction to Python Programming", "Udayan Das, Aubrey Lawson & others"),
  "calculus-volume-1": openStax("calculus-volume-1", "calculus-volume-1_-_WEB.pdf", "Calculus Volume 1", "Gilbert Strang & Edwin “Jed” Herman"),
  "calculus-volume-2": openStax("calculus-volume-2", "calculus-volume-2_-_WEB.pdf", "Calculus Volume 2", "Gilbert Strang & Edwin “Jed” Herman"),
  "calculus-volume-3": openStax("calculus-volume-3", "calculus-volume-3_-_WEB.pdf", "Calculus Volume 3", "Gilbert Strang & Edwin “Jed” Herman"),
  "foundations-information-systems": openStax("foundations-information-systems", "Foundations_of_Information_Systems_-_WEB_oNlbGYl.pdf", "Foundations of Information Systems", "Mahesh S. Raisinghani"),
  "introduction-computer-science": openStax("introduction-computer-science", "Introduction_To_Computer_Science_-_WEB.pdf", "Introduction to Computer Science", "Jean-Claude Franchitti"),
  "organizational-behavior": openStax("organizational-behavior", "organizational-behavior_-_WEB.pdf", "Organizational Behavior", "J. Stewart Black, David S. Bright & others"),
  "principles-management": openStax("principles-management", "principles-management_-_WEB.pdf", "Principles of Management", "David S. Bright, Anastasia H. Cortes & others"),
  "principles-financial-accounting": openStax("principles-financial-accounting", "principles-financial-accounting_-_WEB.pdf", "Principles of Accounting, Volume 1: Financial Accounting", "Mitchell Franklin, Patty Graybeal & others"),
  "principles-managerial-accounting": openStax("principles-managerial-accounting", "principles-managerial-accounting_-_WEB.pdf", "Principles of Accounting, Volume 2: Managerial Accounting", "Mitchell Franklin, Patty Graybeal & others"),
  "principles-economics-3e": openStax("principles-economics-3e", "principles-economics-3e_-_WEB.pdf", "Principles of Economics 3e", "Steven A. Greenlaw, David Shapiro & others"),
  "principles-finance-2e": openStax("principles-finance-2e", "Principles_of_Finance_2e_-_WEB_.pdf", "Principles of Finance 2e", "Julie Dahlquist & Rainford Knight"),
  "principles-marketing": openStax("principles-marketing", "principles-marketing_-_WEB.pdf", "Principles of Marketing", "Maria Gomez Albrecht, Mark Green & others"),
  "introductory-business-statistics-2e": openStax("introductory-business-statistics-2e", "introductory-business-statistics-2e_-_WEB.pdf", "Introductory Business Statistics 2e", "Alexander Holmes, Barbara Illowsky & others"),
  "introductory-statistics-2e": openStax("introductory-statistics-2e", "introductory-statistics-2e_-_WEB.pdf", "Introductory Statistics 2e", "Barbara Illowsky & Susan Dean"),
  "introduction-sociology-3e": openStax("introduction-sociology-3e", "introduction-sociology-3e_-_WEB.pdf", "Introduction to Sociology 3e", "Tonja R. Conerly, Kathleen Holmes & others"),
  "entrepreneurship": openStax("entrepreneurship", "Entrepreneurship-WEB.pdf", "Entrepreneurship", "Michael Laverty & Chris Littel"),
  "principles-data-science": openStax("principles-data-science", "Principles-of-Data-Science-WEB.pdf", "Principles of Data Science", "Shaun V. Ault, Soohyun Nam Liao & others"),
  "introduction-business-2e": openStax("introduction-business-2e", "Introduction_to_Business_2e_-_WEB.pdf", "Introduction to Business 2e", "Lawrence J. Gitman, Carl McDaniel & others"),
  "business-ethics": openStax("business-ethics", "business-ethics_-_WEB.pdf", "Business Ethics", "Stephen M. Byars & Kurt Stanberry"),
  "workplace-software-skills": openStax("workplace-software-skills", "Workplace_Software_and_Skills_-_WEB_IlfJtcP.pdf", "Workplace Software and Skills", "Tammie Bolling, Angela Mitchell & others"),
  "writing-guide": openStax("writing-guide", "WritingGuide-WEB.pdf", "Writing Guide with Handbook", "Michelle Bachelor Robinson, Maria Jerskey & others"),
  "university-physics-volume-1": openStax("university-physics-volume-1", "university-physics-volume-1_-_WEB.pdf", "University Physics Volume 1", "William Moebs, Samuel J. Ling & others"),
  "university-physics-volume-2": openStax("university-physics-volume-2", "university-physics-volume-2_-_WEB.pdf", "University Physics Volume 2", "Samuel J. Ling, William Moebs & others"),
  "university-physics-volume-3": openStax("university-physics-volume-3", "university-physics-volume-3_-_WEB.pdf", "University Physics Volume 3", "Samuel J. Ling, Jeff Sanny & others"),
  "college-algebra-2e": openStax("college-algebra-2e", "college-algebra-2e_-_WEB.pdf", "College Algebra 2e", "Jay Abramson"),
} satisfies Record<string, Reading>;
