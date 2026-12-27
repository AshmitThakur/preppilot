/** Five made-up people. No real person's details are used. They are written the way text comes out of a resume PDF. */
export const RESUMES = {
  strong: `Asha Verma. Software developer. Final year B.Tech, Computer Science.
Experience: Backend intern at a payments startup, 6 months. Built the refund service in Node.js and Postgres, which now handles 9,000 refunds a day without paying anyone twice. Moved webhook handling to a Kafka queue and cut failed syncs from 4% to 0.3%. Wrote 180 unit and integration tests and set up GitHub Actions to run them on every pull request. Was on call every third week and wrote the runbook for bank outages.
Web intern at an investing app, 3 months. Built the watchlist screen in React and TypeScript with live prices over WebSockets. Made the page load in 1.2 seconds on slow phones, down from 4.
Projects: Splitwell, an expense app with 2,300 monthly users. Designed the MySQL tables and indexes, built the Java Spring Boot API, added Redis caching and OAuth sign-in. Answered user emails and wrote the help pages.
Reviewed 60 pull requests for an open source charting library. Taught SQL to 40 juniors in the coding club.
Skills: JavaScript, TypeScript, Java, Go, SQL, React, Node.js, Postgres, MySQL, Redis, Kafka, Docker, AWS.`,

  average: `Rohan Mehta. Third year B.Tech, Information Technology.
Projects: Hostel mess menu app. Built the pages in React and a small Node.js API with Express. Stored meals and ratings in MongoDB. About 70 students used it for one semester.
Library system for a database course. Designed 6 MySQL tables and wrote queries for late books in a team of 3.
Experience: Web development trainee at a local agency, 2 months. Changed the look of client pages in HTML and CSS and fixed small bugs from a list.
Activities: Helped run the college tech fest website.
Skills: JavaScript, React, Node.js, Java basics, SQL, Git.
Courses: Data structures, operating systems, computer networks.`,

  weak: `Karan Singh. Second year B.Tech, Information Technology.
Objective: To work in a reputed company where I can use my skills and grow.
Skills: C, C++, Java, HTML, CSS, JavaScript, Python, SQL, MS Office, teamwork, leadership, hard working.
Projects: Calculator in C++ for a class assignment. Personal web page in HTML from an online tutorial.
Certificates: Python for beginners, 4 hours. Introduction to cloud, 2 hours.
Hobbies: cricket, listening to music.`,

  wrongField: `Meera Nair. Pastry chef.
Experience: Senior pastry cook at a hotel in Kochi, 4 years. Ran the dessert section for 200 covers a night, trained 5 junior cooks and cut food waste by 18% by planning batches from booking numbers. Designed the wedding cake menu.
Commis chef at a bakery, 2 years. Baked bread and croissants from 4 am and kept hygiene records for inspections.
Education: Diploma in hotel management and catering technology.
Skills: laminated dough, chocolate work, menu costing, stock ordering, food safety, team training.
Languages: Malayalam, English, Hindi.`,

  nearlyEmpty: `Dev Patel. Student. Looking for an internship or a job. I am a quick learner and a team player. Email and phone available on request.`,
};

export type ResumeName = keyof typeof RESUMES;
