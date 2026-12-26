/* ---------------------------------------------------------------------------
   CodeBook content. This is the only file to edit when books change.

   BOOKS     key: { title, author, cover, and any of these links }
     free    official page where the book can be read free of charge
     preview { label, url } for a publisher or Google Books page
     mega    CodeBook's own Mega upload (used only when SITE.megaLinksWork)
     search  words for "Find a copy" when title + author finds nothing
     noSearch: true  hides "Find a copy" when a library search finds nothing
   PROGRAMS  semesters: 8 lists of [subject, book key or null, "elective"?]
--------------------------------------------------------------------------- */
const SITE = {
  email: "codebook23@gmail.com",
  // Mega answered "blocked" for every uploaded file when checked on 2026-12-26.
  // Once the Mega links open again, change this to true.
  megaLinksWork: false,
};

const BOOKS = {
  calculus: { title: "Calculus: Early Transcendentals", author: "James Stewart", cover: "math.jpg", mega: "ZS11VAaD#1KuFMGEjqZo8UXOIo5UVidDhhCZC4DFBbfCAxtsVUOsg" },
  computers: { title: "Introduction to Computers", author: "Peter Norton", cover: "content.jpg", mega: "BWUgzRgL#fDKLiGHmoA06bkg-hdCPnleg3t0Oyxo5nfgi0IrFSnE" },
  physics: { title: "Physics for Computer Science Students", author: "Narciso Garcia, Arthur Damask & Steven Schwarz", cover: "physics.jpg", mega: "0C1QRLjI#cGPzEjA_DE5SK2sZlYCPiF8TiJBl3y7AaviCKjo3tak" },
  c: { title: "Programming in C", author: "Stephen G. Kochan", cover: "download.jpg", mega: "Bb8hWRxB#z_t9lI1XeeVeK8IWTwhZ4Hl3GDsVy6rWRgBphnKpcBI" },
  digital: { title: "Digital Logic and Computer Design", author: "M. Morris Mano", cover: "digital.jpg", mega: "xCsDwZjZ#dVtcZ4buS_1zIdGGsttbIzRviG7DLPS7P5Hrs-yRRng" },
  discrete: { title: "Discrete Mathematics: An Open Introduction", author: "Oscar Levin", cover: "cover.png", free: "https://discrete.openmathbooks.org/dmoi3.html", mega: "QHsVQLJC#84d61wuiab5ZgEBuneknaY80o6OCF_aaazhp5Cf8G0I" },
  oop: { title: "Object-Oriented Programming in C++", author: "Robert Lafore", cover: "oop.jpg", noSearch: true, mega: "8OkWHDKA#KNfLtGw0-E9q86Cgl3CofHyt2QWU3JgGecjgggjjugY" },
  micro: { title: "Microprocessors and Interfacing", author: "A. P. Godse & D. A. Godse", cover: "mp.jpg", noSearch: true, mega: "8HchyY7C#s2eJS-wsId5_XKiHMLjDPhJuNUkVz0iOrDB8cRzORog" },
  linear: { title: "Linear Algebra and Its Applications", author: "David C. Lay, Steven R. Lay & Judi J. McDonald", cover: "math2.jpg", mega: "BS9WnaZR#E1EkrNaO1tkH_SMRfx8R4YxIteuAFycwQR3rR_HrD-A" },
  stats1: { title: "Probability and Statistics for Computer Scientists", author: "Michael Baron", cover: "stat.jpg", mega: "ZLdREZiS#H5Wkx_glwsu7ouXTvtQ23ZnuuaKBnWz2sNJDl28FrNA" },
  stats2: { title: "Applied Statistics and Probability for Engineers", author: "Douglas C. Montgomery & George C. Runger", cover: "statt.jpg", mega: "BOE1gTpb#_0pkC91nn7c-0MdPvf55VJPP8OSdfz6qspU23o9159Q" },
  dsa: { title: "Data Structures & Algorithm Analysis in C++", author: "Clifford A. Shaffer", cover: "dsa.jpg", free: "https://people.cs.vt.edu/~shaffer/Book/", mega: "VCkzULLS#EhsUJe9739Ctnv1FOIczjJ8-m-oCzQUcZI_JzobCJaw" },
  numerical: { title: "Numerical Methods for Engineers", author: "Steven C. Chapra & Raymond P. Canale", cover: "nm.jpg", mega: "UfMhCSaR#08ZyBc0U219_tgi2B11DkUhg3YJSf9BQPJSR3FP7xDk" },
  architecture: { title: "Computer System Architecture", author: "M. Morris Mano", cover: "ca.jpg", mega: "xbFTjR4Z#_qTdf4jXpo8ZEHxtrD7zMUFPrUyI7mbKiXRYV9Avm98" },
  graphics: { title: "Computer Graphics, C Version", author: "Donald Hearn & M. Pauline Baker", cover: "graphics.jpg", mega: "wH01EZRK#R6sfR68u_7RdMsXF97X06rJxXxFoiddsjD8z6IxgaVs" },
  toc: { title: "Introduction to the Theory of Computation", author: "Michael Sipser", cover: "toc.jpg", mega: "8adwlBzI#wYSWXxKVm59eZ3z2BWiWVf2aVjbwLPu7lYXYw50nJ1U" },
  network: { title: "Data Communications and Networking", author: "Behrouz A. Forouzan", cover: "network.jpg", mega: "Vf0HQYwK#5PxuuFz0GCnF9xNqKw_n4bU5d1Cb7AhgMKURL-xJcqk" },
  os: { title: "Modern Operating Systems", author: "Andrew S. Tanenbaum & Herbert Bos", cover: "os.jpg", mega: "lecAnBaI#giB6p8YO1gWpNTLVGfjZuDk4tLbVPkPBEmkaw_8N9bM" },
  dbms: { title: "Database Management Systems", author: "Raghu Ramakrishnan & Johannes Gehrke", cover: "dbms.jpg", mega: "5PVGwaII#fjd9XWv2bD8oLfOc1jioaNuyIYTbheqL_p_pPM41J8E" },
  ai: { title: "Artificial Intelligence: A Modern Approach", author: "Stuart Russell & Peter Norvig", cover: "ai.jpg", mega: "5XlGgRoA#Yi8PS67U0Mr-u9Ee_G6Ox1e3i1elQet1MTBa_n0-6dE" },
  algorithms: { title: "Introduction to Algorithms", author: "Cormen, Leiserson, Rivest & Stein", cover: "daa.jpg", mega: "sL1EWaZT#qCBwB_bN1_Ajit-PoaAbiEqOVDQrDNWwoF5WFe3Qv-M" },
  web: { title: "Web Technologies: A Computer Science Perspective", author: "Jeffrey C. Jackson", cover: "web.jpg", mega: "1edTHA6B#baGengCKdKjCw3Q91LILf3GvYHfAFN44pOvJ2enw4E8" },
  sad: { title: "Systems Analysis & Design", author: "Dennis, Wixom & Roth", cover: "sad.jpg", mega: "8OE1RTRT#ndPH9ANO3xBDMXaiuOdXUfGQA_3qokcomMv5DFikhG0" },
  crypto: { title: "Cryptography & Network Security", author: "Behrouz A. Forouzan", cover: "crypto.jpg", search: "Cryptography and Network Security Forouzan", mega: "JT9izCpC#noMuwmis1b1jAlXcW9jFdzY6Uxcywro5LBtf3uNQg3s" },
  simulation: { title: "Discrete-Event System Simulation", author: "Banks, Carson, Nelson & Nicol", cover: "simu.jpg", mega: "oDcwgQDY#36A5geBPycUVPelCjJk2yUIoRhkM3Y2ivIpGR59hIxQ" },
  multimedia: { title: "An Introduction to Digital Multimedia", author: "T. M. Savage & K. E. Vogel", cover: "multi.jpg", preview: { label: "View on O'Reilly", url: "https://learning.oreilly.com/library/view/an-introduction-to/9780763750527/chapter-01.html" } },
  microDesign: { title: "Microprocessors and Microcomputer-Based System Design", author: "Mohamed Rafiquzzaman", cover: "microde.jpg", preview: { label: "View on O'Reilly", url: "https://learning.oreilly.com/library/view/microprocessors-and-microcomputer-based/9781000141467/xhtml/01" } },
  knowledge: { title: "Knowledge Management in Theory and Practice", author: "Kimiz Dalkir", cover: "km.png", mega: "tX1wjbwQ#39qrz3H0Lo0Iri_Am05lqbGKM5UP_T75WQfJLzbgb6Q" },
  image: { title: "Digital Image Processing", author: "Rafael C. Gonzalez & Richard E. Woods", cover: "img.jpg", mega: "Yet13KZS#VI8BJHqvNSdm0fFrnVD2_UW9ZkXogkpgcdptj-CsrtU" },
  wireless: { title: "Wireless Networking", author: "Anurag Kumar, D. Manjunath & Joy Kuri", cover: "wn.jpg", mega: "sL1jUDAT#97_nwb4U4KpMi6wlXFFSj5QnVP5kn1bbyJXbOE53Wbw" },
  egov: { title: "E-Governance in India", author: "Puneet Kumar, Rajesh Sharma & Urmani Kaushal", cover: "egov.jpg", search: "Governance in India Problems Prototypes Prospects", mega: "xT1hGJRb#JdpXlNafhjEb3sudDU5fcdefxWKvUt-cewZ58wG6nWg" },
  se: { title: "Software Engineering", author: "Ian Sommerville", cover: "se.jpg", mega: "JPMxgbTT#JXgup561r3nKzf9qQE1br_tCvtZDhL0qjNk4QWWn8_g" },
  technical: { title: "Technical Writing", author: "Annemarie Hamlin, Chris Rubio & others", cover: "technical.jpg", free: "https://openoregon.pressbooks.pub/technicalwriting/", mega: "sDtgiY4Q#jT7n52Q8-s8GD7pYRoCUOPYqtcFJaiU_NBQheDYAB_w" },
  compiler: { title: "Introduction to Compilers and Language Design", author: "Douglas Thain", cover: "comp.jpg", free: "https://dthain.github.io/books/compiler/", mega: "QOEj2b6Q#vBDLIxoD4VeuLSOb6CvXA1h1JBCvk0DZCpmV06e6kD8" },
  dotnet: { title: "Microsoft Developer Sample Chapters", author: "InformIT", cover: "dotnet.jpg", noSearch: true, mega: "YT0X1JCa#ZWpmieKnc0xjWA_uYOO-voMJJSmtdTCIfwi8clcskOA" },
  ecommerce: { title: "E-commerce: Business, Technology, Society", author: "Kenneth C. Laudon & Carol Guercio Traver", cover: "ecom.jpg", mega: "sL9zwTiI#INyFvutKwdzGx1xptVpUYOpy67lmSJUZ6utCG9-6lWI" },
  automation: { title: "Automation and Robotics", author: "Miltiadis A. Boboulos", cover: "automation.jpg", mega: "MXUhBCyA#b-PsRbu9VkfZQo79k-hd2qcdlE0LIez2gujMv4cfDg8" },
  neural: { title: "Neural Networks and Learning Machines", author: "Simon Haykin", cover: "neural.jpg", mega: "AekhBRLY#uOE3QZzOrKp112bI8p_kSXl5yjp00ys0IghPEbgKhbg" },
  cognitive: { title: "Mind, Body, World: Foundations of Cognitive Science", author: "Michael R. W. Dawson", cover: "cognitive.png", free: "https://open.umn.edu/opentextbooks/textbooks/170", mega: "8LVHEZbA#D2EULupjNEqi_R8H_CMrxu4ZURb6Pgr4NMI-S0500hA" },
  java: { title: "Java: The Complete Reference", author: "Herbert Schildt", cover: "java.jpg", mega: "1KdlBKoB#7CHAqTQTG0YgLTe5wSJQB74zI3BYzIDcL_aOgoqzUP4" },
  datamining: { title: "Data Mining and Data Warehousing", author: "Parteek Bhatia", cover: "datawarehousing.jpg", mega: "VX8ADABL#2v51sFB4XFJFj7kGi1ywmk1-PffAngYCtLOsCrTd3bI" },
  management: { title: "Principles of Management", author: "David S. Bright & others, OpenStax", cover: "principle.png", free: "https://openstax.org/details/books/principles-management", mega: "4H9DyBRQ#ldcIPLZf7NvtuRm5HzEtYD08Mfzwoo7DB9shpEiCaB8" },
  dba: { title: "Database Administration", author: "Craig S. Mullins", cover: "dba.jpg", mega: "ceNEARQL#zVVzZGVbrwFKYLaqFoBFtsHrGl8ugZ4-GNAdU4VkrU8" },
  project: { title: "Software Project Management", author: "Mandeep Kaur (ed.)", cover: "softwareproject.jpg", noSearch: true, mega: "YaF30YyJ#t663oI5N7iuZrnipjB9imCQy2-LqGD8nKciXh4J4-sE" },
  marketing: { title: "International Marketing", author: "Sak Onkvisit & John J. Shaw", cover: "internationalmarketing.jpg", mega: "wWlCGQiK#rCmz8Ph7Nzmg3ZXaTuBzR2gAVCayr6dRP57VXJJ09TM" },
  sysadmin: { title: "The Practice of System and Network Administration", author: "Limoncelli, Hogan & Chalup", cover: "networkandsystem.jpg", mega: "xK92XIxK#QGbfMIcH8LJzg0nllB7XBzO9g2HXYNhsbN2274s_vuA" },
  digitalSystems: { title: "Digital Systems Design", author: "Ramaswamy Palaniappan", cover: "digitalsystem.jpg", mega: "tHshEASb#iLBDURUej1OwoPTPyEYRkjpRoYxIuqtV2gLWUaUx3rU" },
  netsec: { title: "Network Security: A Practical Approach", author: "Jan L. Harrington", cover: "networksecurity.jpg", mega: "cTlz0QZQ#SjFEanXnG5DadY-sINDWZ06GLyHfq4I0qw7SE2w1Vkk" },
  retrieval: { title: "Introduction to Information Retrieval", author: "Manning, Raghavan & Schütze", cover: "information.jpg", free: "https://nlp.stanford.edu/IR-book/", mega: "ZKlyCZiI#EfsbDd06p5kCTVkvumK--UTzO7zN1Nkb6dyKGExdG-4" },
  advdb: { title: "Advanced Database Management Systems", author: "Mahesh Mali", cover: "advanceddatabase.jpg", noSearch: true, mega: "JW0BmawK#Bvhp-UNMGc-E_11uYeWZc6YEKrI_-vXM-5NCpnATXUA" },
  cloud: { title: "Cloud Computing", author: "Sandeep Bhowmik", cover: "cloudcomputing.jpg", mega: "hLdzAA4L#AiMtmN0M-AoIcHB0nLKAVhzhVtctQMLG9gWafyek7Hg" },
  gis: { title: "Geographic Information Systems Basics", author: "Jonathan E. Campbell & Michael Shin", cover: "geographical.jpg", free: "https://open.umn.edu/opentextbooks/textbooks/67", mega: "cCVXDbqS#J_8_1WKhqDPXwyA-hLHz0SJiNvwV9DGO5B5MPY2NlOY" },
  oodb: { title: "Object-Oriented Database Design Clearly Explained", author: "Jan L. Harrington", cover: "objectorienteddatabase.jpg", preview: { label: "Preview on Google Books", url: "https://books.google.com.np/books?id=MRhSAo5ikJ4C" } },
  intlBusiness: { title: "International Business", author: "Mason A. Carpenter", cover: "internationalbusiness.png", free: "https://saylordotorg.github.io/text_international-business/", mega: "FaV3DBiC#-zSbvz40BwClFefRiz7tOUraviS3wqsUcpuTNKzfJRY" },
  embedded: { title: "Introduction to Embedded Systems", author: "Edward Ashford Lee & Sanjit Arunkumar Seshia", cover: "embeddedsystem.jpg", free: "https://ptolemy.berkeley.edu/books/leeseshia/", mega: "AesxXAgK#AX38b1BhUEThxPpNN4y1SGLHt7-zRHwq_vGzhBlG-nU" },
  mobile: { title: "Mobile Application Development", author: "B. Ravinder Goud & Dr. M. Gopichand", cover: "mobileapplicationdevelopment.jpg", noSearch: true, mega: "lLUyDYYL#1YpB-UUW9Cm2z8jLim2qCkpO4BOB27j0Z5hwysCSCgw" },
};

const E = "elective";
const PROGRAMS = {
  csit: {
    name: "BSc CSIT",
    page: "bsccsit.html",
    semesters: [
      [["Mathematics I", "calculus"], ["Introduction to Information Technology", "computers"], ["Physics", "physics"], ["C Programming", "c"], ["Digital Logic", "digital"]],
      [["Discrete Structure", "discrete"], ["Object Oriented Programming", "oop"], ["Microprocessor", "micro"], ["Mathematics II", "linear"], ["Statistics I", "stats1"]],
      [["Statistics II", "stats2"], ["Data Structures and Algorithms", "dsa"], ["Numerical Method", "numerical"], ["Computer Architecture", "architecture"], ["Computer Graphics", "graphics"]],
      [["Theory of Computation", "toc"], ["Computer Networks", "network"], ["Operating Systems", "os"], ["Database Management System", "dbms"], ["Artificial Intelligence", "ai"]],
      [["Design and Analysis of Algorithms", "algorithms"], ["Web Technology", "web"], ["System Analysis and Design", "sad"], ["Cryptography", "crypto"], ["Simulation and Modeling", "simulation"],
        ["Multimedia Computing", "multimedia", E], ["Microprocessor Based Design", "microDesign", E], ["Knowledge Management", "knowledge", E], ["Image Processing", "image", E], ["Wireless Networking", "wireless", E], ["Society and Ethics in Information Technology", null, E]],
      [["Software Engineering", "se"], ["Compiler Design and Construction", "compiler"], ["E-Governance", "egov"], ["NET Centric Computing", "dotnet"], ["Technical Writing", "technical"],
        ["E-Commerce", "ecommerce", E], ["Automation and Robotics", "automation", E], ["Neural Networks", "neural", E], ["Cognitive Science", "cognitive", E], ["Applied Logic", null, E], ["Computer Hardware Design", null, E]],
      [["Advanced Java Programming", "java"], ["Data Warehousing and Data Mining", "datamining"], ["Principles of Management", "management"], ["Project Work", null],
        ["Information Retrieval", "retrieval", E], ["Database Administration", "dba", E], ["Software Project Management", "project", E], ["Network Security", "netsec", E], ["Digital System Design", "digitalSystems", E], ["Network and System Administration", "sysadmin", E], ["International Marketing", "marketing", E]],
      [["Advanced Database", "advdb"], ["Internship", null],
        ["Introduction to Cloud Computing", "cloud", E], ["Geographical Information System", "gis", E], ["Distributed and Object Oriented Database", "oodb", E], ["International Business Management", "intlBusiness", E], ["Embedded Systems Programming", "embedded", E], ["Mobile Application Development", "mobile", E], ["Advanced Networking with IPv6", null, E], ["Distributed Networking", null, E], ["Game Technology", null, E], ["Decision Support System and Expert System", null, E]],
    ],
  },
  bim: {
    name: "BIM",
    page: "bim.html",
    semesters: [
      [["Foundation of Information Technology", "computers"], ["C Programming", "c"], ["Basic Mathematics", "calculus"], ["English I", null], ["Foundation of Business Management", null]],
      [["Digital Logic", "digital"], ["Object Oriented Programming with Java", "java"], ["Discrete Structures", "discrete"], ["Business Communications", null], ["Organization Behavior and Human Resource Management", null]],
      [["Data Structures and Algorithms", "dsa"], ["Microprocessor and Computer Architecture", "micro"], ["Web Technology I", "web"], ["Financial Accounting", null], ["Business Statistics", null]],
      [["Operating System", "os"], ["Web Technology II", "web"], ["Database Management System", "dbms"], ["Business Data Communication and Networking", "network"], ["Cost and Management Accounting", null], ["Economics for Business", null]],
      [["Artificial Intelligence", "ai"], ["Information Security", "crypto"], ["Software Design and Development", null], ["Programming with Python", null], ["Fundamentals of Marketing", null]],
      [["Business Information Systems", null], ["IT Ethics and Cybersecurity", null], ["Fundamentals of Corporate Finance", null], ["Business Research Methods", null], ["Business Environment", null], ["Project", null]],
      [["E-Commerce and Internet Marketing", "ecommerce"], ["Sociology for Business Management", null, E], ["Operations Management", null, E], ["Strategic Management", null, E]],
      [["IT Entrepreneurship and Management", null], ["Business Intelligence", null], ["Digital Economy", null], ["Internship", null], ["Advanced Networking with IPv6", null, E], ["Distributed Networking", null, E]],
    ],
  },
};
