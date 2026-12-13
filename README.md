# K53 Learner's Licence Mock Test

A free practice test for the South African K53 learner's licence (light motor vehicle, Code B).
It runs entirely in the browser, so it can be hosted as a static site on GitHub Pages.

**Open the test:** start at `index.html`, which redirects to `Views/start-test.html`.

## How it works

- Each test draws 64 random questions from the bank, in the same split as the computerised
  learner's licence test: 28 Rules of the road, 28 Road signs and 8 Controls of the vehicle.
- You have 20 minutes. Answers are saved as you go and the test submits when time runs out.
- To pass you need at least 22/28 for rules, 23/28 for signs and 6/8 for controls. Failing any
  one section fails the test.
- Results show your score per section and every incorrect or unanswered question with the
  correct answer and an explanation.
- Test history is stored only in your own browser (localStorage). There are no accounts and
  nothing is sent to a server.

## Project layout

| Path | Contents |
|---|---|
| `Views/` | The pages, styles and scripts |
| `Views/js/api.js` | Builds tests, saves answers and scores results in the browser |
| `Assets/extracted_pdf_questions.json` | The question bank |
| `Assets/extracted_pdf_questions_images/` | Sign, marking and vehicle-control images |

To run it locally, serve the folder with any static web server, for example
`python -m http.server 8000`, and open <http://localhost:8000>.

## Background

This is a static spin-off of a group IT project, *Learners License Mock Test*, which uses a
Spring Boot and MySQL backend with accounts. The frontend design comes from that project;
this version replaces the backend with browser-only logic so it can be published for free.
Thanks to the original team: Jason Jenkinson, Miriam, Tashiv and Sergio Daniels.

The answer explanations were written for this project. This site is an independent study aid
and is not affiliated with or endorsed by the Department of Transport, the RTMC or NaTIS.
Always check the official K53 manual and the National Road Traffic Act and Regulations.
