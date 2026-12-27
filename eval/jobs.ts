/**
 * 20 job descriptions for testing. The companies are real. The job descriptions were written for this
 * test in the style of real ones, so they are not real openings.
 *
 * `heldBack` jobs are never used to decide on a change. They were picked at random before the first run.
 */
export type Job = { id: string; company: string; heldBack?: true; text: string };

export const JOBS: Job[] = [
  {
    id: "razorpay",
    company: "Razorpay",
    text: `Software Engineering Intern, Payments
You will join the team that runs refunds and settlements for merchants.
What you will do: build and test REST APIs in Go and Node.js, write SQL to find mismatched settlements, add automated tests before each release, fix bugs reported by the merchant support team, and document how each service behaves when a bank is down.
What we're looking for: good programming basics in any language, some experience building a backend service, comfort with a relational database such as MySQL or Postgres, and clear written communication. Knowledge of queues such as Kafka is a plus.
Eligibility: B.Tech or M.Tech, 2027 graduates only. Six months in Bengaluru from January. Stipend Rs 50,000 a month.`,
  },
  {
    id: "postman",
    company: "Postman",
    heldBack: true,
    text: `Software Development Engineer in Test
Own the quality of the Postman desktop app and its collection runner.
Responsibilities: design end-to-end test suites in Playwright, keep the CI pipeline fast and free of flaky tests, write API contract tests, work with developers on testable designs, and report release risk to the product manager every week.
Requirements: 2 to 4 years in test automation, strong JavaScript or TypeScript, experience with CI tools such as GitHub Actions or Jenkins, and good knowledge of HTTP and REST. Experience testing Electron apps is useful.
Location: Bengaluru, three days a week in the office.`,
  },
  {
    id: "zerodha",
    company: "Zerodha",
    text: `Frontend Developer, Kite
Kite is our trading platform, used by lakhs of investors every market day.
You will: build order forms, charts and watchlists that update live over WebSockets; keep the web app small and fast on slow phones; write accessible HTML and CSS without heavy frameworks; and work directly with backend developers, with no layers of managers.
You should have: strong JavaScript, experience with Vue or React, a good eye for detail, and something you have built that people use. Interest in the stock market helps.
We don't care about degrees. The role is remote within India.`,
  },
  {
    id: "swiggy",
    company: "Swiggy",
    text: `Data Analyst, Instamart
Help our dark stores decide what to stock and when.
Your work: write SQL on large order tables, build dashboards for city managers, forecast demand for fresh items, run A/B tests on delivery fees, and present findings to the category team each week.
You bring: 1 to 3 years as an analyst, excellent SQL, Python or R for analysis, a working knowledge of statistics and experiment design, and experience with Tableau, Power BI or similar.
Based in Bengaluru. Any graduate degree with a numbers background.`,
  },
  {
    id: "cred",
    company: "CRED",
    text: `Android Engineer
Members use CRED to pay credit card bills and earn rewards. Design matters a lot here.
What you'll own: new screens in Kotlin and Jetpack Compose, smooth animations at 120 frames a second, app start time and crash rate, and the shared design system used by all Android teams.
What you need: 3+ years of Android development, deep Kotlin, an understanding of coroutines, app performance tools and the Play Store release process. A published app is a strong plus.
Bengaluru, five days in office.`,
  },
  {
    id: "freshworks",
    company: "Freshworks",
    heldBack: true,
    text: `Technical Support Engineer, Freshdesk
Be the person customers trust when their help desk stops working.
Day to day: answer technical tickets from customers in the US and Europe, reproduce problems and read server logs, call REST APIs to test integrations, write help articles, and pass clear bug reports to engineering.
Must have: 1 to 2 years in a customer-facing technical role, excellent spoken and written English, basic HTML, JavaScript and SQL, and patience.
Chennai office. Night shifts on a rota.`,
  },
  {
    id: "atlassian",
    company: "Atlassian",
    text: `Site Reliability Engineer
Keep Jira and Confluence Cloud running for teams everywhere.
You'll be: on call one week in six, leading incident reviews without blame, writing Terraform for AWS, building alerts that wake people only when they should, and removing manual work with Python or Go.
You have: 4+ years running production systems, strong Linux and networking, Kubernetes in production, and experience setting service level objectives.
Remote in India. Must overlap with Sydney hours.`,
  },
  {
    id: "flipkart",
    company: "Flipkart",
    text: `Machine Learning Engineer, Search Ranking
Improve what shoppers see when they search in English, Hindi and mixed language.
Key duties: train and test ranking models on click data, build features in Spark, serve models under 50 milliseconds, run online experiments, and work with search quality raters.
Requirements: 2+ years in machine learning, strong Python, PyTorch or TensorFlow, knowledge of learning to rank and embeddings, and experience putting models into production.
B.Tech or higher in a related field. Bengaluru.`,
  },
  {
    id: "groww",
    company: "Groww",
    text: `Backend Engineer (0 to 2 years)
Groww helps people invest in stocks and mutual funds.
The job: build Java Spring Boot services for mutual fund orders, design MySQL tables and indexes, use Redis for caching, write unit and integration tests, review teammates' code, and help on call when orders fail.
We want: solid data structures and algorithms, Java or another typed language, experience with SQL databases, an understanding of how web services fail, and an ownership mindset.
Bengaluru. 2025 or 2026 graduates may also apply.`,
  },
  {
    id: "chargebee",
    company: "Chargebee",
    text: `Integrations Engineer
Connect Chargebee's subscription billing with tools like Salesforce, Xero and Slack.
What you'll do: build and maintain connectors in Node.js, handle webhooks that arrive twice or out of order, read other companies' API documents, talk to customers about failed syncs, and write clear setup guides.
What you need: 1 to 3 years of backend experience, REST and OAuth, JavaScript or Java, a relational database, and good English for customer calls.
Chennai or remote in India.`,
  },
  {
    id: "ather",
    company: "Ather Energy",
    heldBack: true,
    text: `Embedded Software Engineer, Battery Management
Write the firmware that keeps scooter batteries safe.
Responsibilities: C code for microcontrollers, state-of-charge estimation, CAN bus messages between the battery and the vehicle, tests on a hardware rig, and root cause analysis of field failures.
Requirements: B.E. in electronics or electrical, 2+ years of embedded C, experience with an RTOS and CAN, skill with an oscilloscope, and awareness of ISO 26262.
Bengaluru and Hosur plant visits.`,
  },
  {
    id: "slice",
    company: "slice",
    heldBack: true,
    text: `Full Stack Developer
slice is building a bank for young Indians.
You will: ship features end to end in React and Node.js, design APIs for savings accounts and UPI payments, model data in Postgres, add tests and monitoring to what you ship, and sit with customer support once a month.
You are: comfortable with TypeScript, have built and launched a web app, know SQL, care about security, and ask why before how.
Bengaluru. Up to 2 years of experience.`,
  },
  {
    id: "apollo",
    company: "Apollo Hospitals",
    text: `Staff Nurse, Intensive Care Unit
Care for critically ill adults in a 24-bed ICU.
Duties: monitor patients on ventilators, give medicines and record doses, keep infection control standards, respond to emergencies with the code team, update families kindly, and train new nurses.
Requirements: B.Sc Nursing or GNM, registration with the state nursing council, 1+ years in critical care, BLS and ACLS certificates, and calm under pressure.
Hyderabad. Rotating shifts.`,
  },
  {
    id: "asianpaints",
    company: "Asian Paints",
    heldBack: true,
    text: `Territory Sales Executive
Grow our paint and waterproofing business through dealers in Nashik.
What you'll do: visit 8 to 10 dealers a day, meet monthly sales targets, launch new products, collect payments on time, solve complaints about colour matching, and watch what competitors are doing.
What we look for: MBA in marketing or 2 years in field sales, fluent Marathi and Hindi, a two-wheeler licence, and comfort with numbers.
Nashik, with daily travel.`,
  },
  {
    id: "deloitte",
    company: "Deloitte",
    text: `Audit Associate
Join statutory audits of listed manufacturing clients.
Responsibilities: test revenue and inventory balances, attend stock counts, document work papers to audit standards, check compliance with Ind AS, raise exceptions with the manager, and keep client data confidential.
Qualifications: CA qualified or semi-qualified, articleship at an audit firm, strong Excel, knowledge of Ind AS and Standards on Auditing.
Mumbai, with travel to client sites.`,
  },
  {
    id: "titan",
    company: "Titan",
    text: `Store Manager, Tanishq
Run a jewellery showroom with a team of 18.
You will: meet monthly sales and gold exchange targets, coach sales staff, handle wedding customers personally, keep stock and hallmarking records exact, plan displays for Dhanteras and Akshaya Tritiya, and settle complaints on the spot.
You need: 5+ years in retail with at least 2 leading a team, jewellery or luxury experience, good Tamil and English, and strong numbers.
Coimbatore.`,
  },
  {
    id: "delhivery",
    company: "Delhivery",
    text: `Hub Operations Manager
Run a night sorting hub that handles 80,000 parcels.
Key work: plan shifts for 120 people, keep sorting errors under 0.5%, get every truck out on time, cut cost per parcel, run safety drills, and use dashboards to find the slowest step.
Requirements: 3+ years in logistics or manufacturing, experience managing contract workers, Excel, knowledge of lean methods, and willingness to work nights.
Bhiwandi.`,
  },
  {
    id: "teachforindia",
    company: "Teach For India",
    text: `Fellow
A two-year, full-time paid fellowship teaching in an under-resourced school.
What fellows do: teach English and maths to 40 children in grades 3 to 8, plan lessons and track each child's progress, visit families at home, work with the school principal, and run a project that helps the whole school.
We look for: leadership shown in college, work or community, belief in every child, resilience, and clear English.
Graduates of any subject by June 2027. Placed in Mumbai, Pune, Delhi, Chennai, Hyderabad, Ahmedabad, Bengaluru or Kolkata.`,
  },
  {
    id: "nykaa",
    company: "Nykaa",
    heldBack: true,
    text: `Social Media Content Executive
Make beauty content that people save and share.
Your week: write and film 12 short videos, plan the Instagram calendar for launches and the Pink Friday sale, work with creators and check that ads are labelled, answer comments in our voice, and report reach and saves every Monday.
You need: 1 to 2 years running a brand's social accounts, video editing in CapCut or Premiere Pro, good Hinglish writing, and real interest in makeup and skincare.
Mumbai.`,
  },
  {
    id: "tatasteel",
    company: "Tata Steel",
    text: `Maintenance Engineer, Hot Strip Mill
Keep the mill rolling safely.
Duties: plan preventive maintenance of rollers, gearboxes and hydraulic systems, lead breakdown repairs, study vibration data to predict failures, manage spare parts, and make sure lock-out rules are followed every time.
Requirements: B.Tech in mechanical engineering, 2+ years in heavy industry, hydraulics, SAP plant maintenance, and a record of safe work.
Jamshedpur. Shift work.`,
  },
];
