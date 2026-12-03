# ExamPro — Online Examination System

A responsive student practice-exam project built with HTML, CSS and vanilla JavaScript. **No AI service, API key, Node.js, or package installation is required.**

## Features
- 100+ built-in practice exams across multiple categories
- Student login/sign-up demo shown on entry
- Timed multiple-choice quizzes, question navigation and auto-submit
- Automatic scoring, result summaries, and answer explanations
- Search, category filters, saved exams, and result history
- Dark/light mode, dashboard, study coach, Pomodoro focus timer, study planner, readiness meter, weekly goals and mistake notebook
- Manual Quiz Builder: create a quiz by entering a title, subject, time limit, questions, four options, correct answer, and explanation
- Custom quizzes are saved in the current browser and appear in Explore Exams

## Run the project
1. Extract the ZIP file.
2. Open the extracted `ExamPro_Online_Examination_System` folder in VS Code.
3. Open `index.html` directly in a browser, or use the VS Code Live Server extension.
4. Create a demo account or log in.
5. To create a quiz, go to **Exam Lab → Create a practice quiz**. Enter the quiz details, fill in each question and four options, choose the correct answer, then click **Add question to quiz**. Repeat for every question and click **Create quiz**.
6. Find your new quiz under **Explore Exams** or click **Attend quiz** after creation.

## Add questions manually
Each question contains: question text (`q`), four option strings (`options`), the zero-based index of the correct option (`answer`, where 0=A, 1=B, 2=C, 3=D), and an explanation. You can also add built-in questions by editing `js/questions.js` and following the existing format.

## Important notes
- This is a front-end demo. Login credentials, history, and custom quizzes are stored in browser LocalStorage and do not sync across devices. Do not use a real/reused password.
- Custom quizzes created in one browser profile are not automatically available to other students or devices. A shared organiser/student platform requires a secure backend and database.
- Check manually entered answers before publishing a quiz.

## Project structure
```text
ExamPro_Online_Examination_System/
├── index.html
├── README.md
├── css/
│   └── style.css
└── js/
    ├── app.js
    └── questions.js
```
