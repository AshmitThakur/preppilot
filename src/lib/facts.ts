/**
 * The facts on the waiting screen. Each one was read on the page it links to.
 * `year` is when that page was published or last updated. If the page gives no date, `undated` is set
 * and `year` is when it was checked.
 */
export type Fact = {
  kind: "Startup story" | "Job market" | "Interview tip" | "Odd fact";
  text: string;
  source: string;
  url: string;
  year: number;
  undated?: true;
};

export const FACTS: Fact[] = [
  // Startup stories
  {
    kind: "Startup story",
    text: "YouTube began as a video dating site. After five days, nobody had uploaded a video.",
    source: "Digital Trends",
    url: "https://www.digitaltrends.com/web/youtube-dating-service-co-founder/",
    year: 2016,
  },
  {
    kind: "Startup story",
    text: "After investors rejected Airbnb in 2008, its founders sold election-themed cereal to raise money.",
    source: "CNBC",
    url: "https://www.cnbc.com/2023/04/18/airbnb-ceo-says-he-wooed-first-investors-with-boxes-of-cereal.html",
    year: 2023,
  },
  {
    kind: "Startup story",
    text: "Slack started as a chat tool that a games company built for its own team.",
    source: "TechCrunch",
    url: "https://techcrunch.com/2019/05/30/the-slack-origin-story",
    year: 2019,
  },
  {
    kind: "Startup story",
    text: "Facebook turned Brian Acton down for a job in 2009. In 2014 it agreed to buy WhatsApp, his app.",
    source: "The Next Web",
    url: "https://thenextweb.com/news/facebook-turned-whatsapp-co-founder-brian-acton-job-2009",
    year: 2014,
  },
  {
    kind: "Startup story",
    text: "Shopify's software was first built to run an online snowboard shop.",
    source: "Fortune",
    url: "https://fortune.com/2017/03/15/shopify-ecommerce-revolution/",
    year: 2017,
  },
  {
    kind: "Startup story",
    text: "One demo video took Dropbox's waiting list from 5,000 people to 75,000 overnight.",
    source: "TechCrunch",
    url: "https://techcrunch.com/2011/10/19/dropbox-minimal-viable-product",
    year: 2011,
  },
  {
    kind: "Startup story",
    text: "Netflix's founders say they offered it to Blockbuster for $50 million in 2000. Blockbuster declined.",
    source: "Newsweek",
    url: "https://newsweek.com/fact-check-did-blockbuster-turn-downchance-buy-netflix-50-million-1575557",
    year: 2022,
  },
  {
    kind: "Startup story",
    text: "The first thing Flipkart sold, in 2007, was the book Leaving Microsoft to Change the World.",
    source: "Business Today",
    url: "https://www.businesstoday.in/latest/economy-politics/story/flipkart-walmart-deal-how-two-iitians-created-usd-20-billion-company-distributing-bookmarks-outside-bookstores-107420-2018-05-09",
    year: 2018,
  },
  {
    kind: "Startup story",
    text: "Zomato was called Foodiebay when it launched in 2008.",
    source: "Entrepreneur India",
    url: "https://india.entrepreneur.com/news-and-trends/from-featuring-scanned-restaurant-menu-cards-to-ipo-the/377361",
    year: 2021,
  },
  {
    kind: "Startup story",
    text: "Google was offered to Excite in 1999 for under $1 million. Excite didn't want it.",
    source: "TechCrunch",
    url: "https://techcrunch.com/2010/09/29/google-excite/",
    year: 2010,
  },

  // Job market
  {
    kind: "Job market",
    text: "70% of employers in a 2026 NACE survey use skills-based hiring for entry-level jobs.",
    source: "NACE",
    url: "https://naceweb.org/about-us/press/2026/skills-based-hiring-grows-but-college-students-dont-fully-understand-it",
    year: 2026,
  },
  {
    kind: "Job market",
    text: "Americans born from 1957 to 1964 held 12.9 jobs on average between ages 18 and 58.",
    source: "US Bureau of Labor Statistics",
    url: "https://www.bls.gov/opub/ted/2025/people-born-from-1957-to-1964-held-an-average-of-12-9-jobs-from-ages-18-to-58.htm",
    year: 2025,
  },
  {
    kind: "Job market",
    text: "In January 2026, the median US worker had been with their employer for 4.1 years.",
    source: "US Bureau of Labor Statistics",
    url: "https://www.bls.gov/opub/ted/2026/median-tenure-with-current-employer-was-4-1-years-in-january-2026.htm",
    year: 2026,
  },
  {
    kind: "Job market",
    text: "Employers in a 2026 NACE survey turned 63.1% of their interns into full-time hires, on average.",
    source: "NACE",
    url: "https://naceweb.org/talent-acquisition/internships/intern-conversion-rate-hits-highest-mark-in-five-years",
    year: 2026,
  },
  {
    kind: "Job market",
    text: "Nearly 90% of employers in a NACE survey look for proof of problem-solving on a resume.",
    source: "NACE",
    url: "https://naceweb.org/talent-acquisition/candidate-selection/what-employers-seek-on-a-resume",
    year: 2024,
  },
  {
    kind: "Job market",
    text: "Nurse practitioner is projected to be the fastest-growing US job from 2025 to 2035, up 41%.",
    source: "US Bureau of Labor Statistics",
    url: "https://www.bls.gov/ooh/fastest-growing.htm",
    year: 2026,
  },
  {
    kind: "Job market",
    text: "By 2030, 170 million new jobs are expected worldwide, while 92 million are displaced.",
    source: "World Economic Forum, on Eco-Business",
    url: "https://www.eco-business.com/press-releases/future-of-jobs-report-2025-78-million-new-jobs-by-2030-but-urgent-upskilling-needed-to-prepare-workforces/",
    year: 2025,
  },
  {
    kind: "Job market",
    text: "The India Skills Report 2026 puts India's employability at 56.35%, up from 54.81% a year before.",
    source: "Deccan Chronicle",
    url: "https://www.deccanchronicle.com/jobs-and-education/india-emerges-global-talent-powerhouse-with-5635-employability-1916290",
    year: 2025,
  },
  {
    kind: "Job market",
    text: "Youth unemployment around the world was 13% in 2023, the lowest in 15 years.",
    source: "International Labour Organization",
    url: "https://www.ilo.org/publications/major-publications/global-employment-trends-youth-2024",
    year: 2024,
  },

  // Interview tips
  {
    kind: "Interview tip",
    text: "A 2022 review found interviews with set questions were the best predictor of job performance.",
    source: "Cambridge University Press",
    url: "https://www.cambridge.org/core/product/A20984B138319E3D432E643978BF026D/core-reader",
    year: 2023,
  },
  {
    kind: "Interview tip",
    text: "Put your best work near the top. Recruiters in a 2018 study first looked at a resume for 7.4 seconds.",
    source: "HR Dive",
    url: "https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/",
    year: 2018,
  },
  {
    kind: "Interview tip",
    text: "Test yourself. A week later, students who did recalled 61% of a text. Rereaders recalled 40%.",
    source: "Washington University",
    url: "https://source.washu.edu/2006/03/repeated-testtaking-better-for-retention-than-repeated-studying/",
    year: 2006,
  },
  {
    kind: "Interview tip",
    text: "Tell a story in four parts: the situation, the task, your action and the result.",
    source: "National Careers Service",
    url: "https://nationalcareers.service.gov.uk/careers-advice/interview-advice/the-star-method",
    year: 2026,
    undated: true,
  },
  {
    kind: "Interview tip",
    text: "Send a thank-you note. In a 2017 survey, HR managers said only 24% of applicants do.",
    source: "CPA Practice Advisor",
    url: "https://www.cpapracticeadvisor.com/2017/11/21/the-thank-you-note-a-valuable-tool-when-interviewing/28018/",
    year: 2017,
  },
  {
    kind: "Interview tip",
    text: "Didn't understand a question? Ask the interviewer to repeat or explain it.",
    source: "National Careers Service",
    url: "https://nationalcareers.service.gov.uk/careers-advice/interview-advice",
    year: 2026,
    undated: true,
  },
  {
    kind: "Interview tip",
    text: "Before a video interview, test your microphone and check your internet connection.",
    source: "National Careers Service",
    url: "https://nationalcareers.service.gov.uk/careers-advice/how-to-do-well-in-video-interviews/",
    year: 2026,
    undated: true,
  },
  {
    kind: "Interview tip",
    text: "Have a few questions ready to ask at the end. It shows you're interested.",
    source: "Prospects",
    url: "https://www.prospects.ac.uk/careers-advice/interview-tips/7-good-questions-to-ask-at-an-interview",
    year: 2025,
  },
  {
    kind: "Interview tip",
    text: "It's fine to pause and think before you answer a difficult question.",
    source: "Prospects",
    url: "https://www.prospects.ac.uk/careers-advice/interview-tips/how-to-prepare-for-an-interview",
    year: 2025,
  },
  {
    kind: "Interview tip",
    text: "Reread the job description before you go. It lists the skills the employer wants.",
    source: "National Careers Service",
    url: "https://nationalcareers.service.gov.uk/careers-advice/interview-advice",
    year: 2026,
    undated: true,
  },
  {
    kind: "Interview tip",
    text: "Nervous? In one study, saying \"I am excited\" led to better speeches than saying \"I am calm\".",
    source: "American Psychological Association",
    url: "https://www.eurekalert.org/news-releases/607078",
    year: 2013,
  },

  // Odd facts
  {
    kind: "Odd fact",
    text: "In about 1947, a moth was taped into a computer's log: \"First actual case of bug being found.\"",
    source: "Wikipedia",
    url: "https://en.wikipedia.org/wiki/Software_bug",
    year: 2026,
  },
  {
    kind: "Odd fact",
    text: "Bluetooth is named after a king: Harald \"Bluetooth\" Gormsson.",
    source: "Bluetooth SIG",
    url: "https://www.bluetooth.com/about-us/bluetooth-origin/",
    year: 2026,
    undated: true,
  },
  {
    kind: "Odd fact",
    text: "An octopus has three hearts and blue blood.",
    source: "Natural History Museum",
    url: "https://www.nhm.ac.uk/discover/octopuses-keep-surprising-us-here-are-eight-examples-how.html",
    year: 2026,
    undated: true,
  },
  {
    kind: "Odd fact",
    text: "A day on Venus is longer than its year.",
    source: "NASA",
    url: "https://science.nasa.gov/venus/venus-facts/",
    year: 2026,
  },
  {
    kind: "Odd fact",
    text: "The shortest scheduled domestic flight is 2.74 km, between two Orkney islands.",
    source: "Guinness World Records",
    url: "https://www.guinnessworldrecords.com/world-records/63191-shortest-domestic-scheduled-flight",
    year: 2026,
    undated: true,
  },
  {
    kind: "Odd fact",
    text: "Sharks were around before trees existed.",
    source: "Natural History Museum",
    url: "https://www.nhm.ac.uk/discover/shark-evolution-a-450-million-year-timeline.html",
    year: 2026,
    undated: true,
  },
  {
    kind: "Odd fact",
    text: "An airplane's black box is bright orange, so it's easier to find.",
    source: "Wikipedia",
    url: "https://en.wikipedia.org/wiki/Flight_recorder",
    year: 2026,
  },
  {
    kind: "Odd fact",
    text: "The first webcam watched a coffee pot at the University of Cambridge.",
    source: "Wikipedia",
    url: "https://en.wikipedia.org/wiki/Trojan_Room_coffee_pot",
    year: 2026,
  },
  {
    kind: "Odd fact",
    text: "Nintendo started in 1889, making playing cards.",
    source: "Nintendo",
    url: "https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html",
    year: 2026,
    undated: true,
  },
  {
    kind: "Odd fact",
    text: "Airport flip boards are often called Solari boards, after the Italian firm that made them.",
    source: "Wikipedia",
    url: "https://en.wikipedia.org/wiki/Split-flap_display",
    year: 2026,
  },
];
