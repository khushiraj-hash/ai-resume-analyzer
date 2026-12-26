# AI Resume Analyzer 🚀

An AI-powered resume analysis and interview preparation platform that helps job seekers understand how well their resumes align with a target job description and prepare more effectively for interviews.

Upload your resume, provide a job description, and add a brief self-description to generate an AI-assisted analysis and personalized interview preparation report.

## ✨ Features

- **Resume Upload:** Upload your resume in PDF format for analysis.
- **Job Description Analysis:** Evaluate your resume against a target job description.
- **AI-Powered Insights:** Generate personalized insights using Google's Gemini API.
- **Interview Preparation:** Generate an interview preparation plan based on your resume and target role.
- **User Authentication:** Secure registration and login functionality.
- **Report Management:** Store and manage generated interview reports.
- **Responsive Interface:** Clean and user-friendly frontend experience.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, SCSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| AI Integration | Google Gemini API |
| Authentication | JWT |
| File Processing | PDF parsing |
| Development Tools | Git, GitHub, VS Code |

## 📁 Project Structure

```text
ai-resume-analyzer/
│
├── Backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── package.json
│   └── server.js
│
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── assets/
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md
```

## ⚙️ Getting Started

Use Node.js 24 for both the backend and the frontend. Install each package from its own lockfile.

### 1. Clone the Repository

```bash
git clone https://github.com/khushiraj-hash/ai-resume-analyzer.git

cd ai-resume-analyzer
```

### 2. Set Up the Backend

```bash
cd Backend
npm ci
```

For a new setup, copy `Backend/.env.example` to `Backend/.env` and fill in your private credentials.

```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GOOGLE_GENAI_API_KEY=your_gemini_api_key
```

Start the backend server:

```bash
npm run dev
```

### 3. Set Up the Frontend

Open another terminal:

```bash
cd Frontend
npm ci
```

Local development defaults to the API origin below. To override it, copy `Frontend/.env.example` to `Frontend/.env` and set the backend origin without an `/api` suffix.

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

### 4. Open the Application

Visit:

```text
http://localhost:5173
```

## Backend regression tests

From the repository root, install the backend dependencies once, then run the suite.

```bash
npm ci --prefix Backend
npm test
```

The tests start Express on temporary loopback ports and use fictional data in place of MongoDB and Gemini. No credentials or running server are required. Allow Puppeteer to install Chrome during backend installation for the PDF tests.

## Production startup

Use Node.js 24 and the repository root. Set the server variables described below in the host's environment. The build needs frontend development dependencies, including Sass.

```bash
npm ci --prefix Frontend --include=dev
npm run build
npm ci --prefix Backend --omit=dev
npm start
```

With `NODE_ENV=production`, Express serves `Frontend/dist` and `/api` on the same origin. Keep both directories in the deployment. The build uses relative API paths, even if a local development URL is configured.

Set `NODE_ENV=production`, `MONGO_URI` to a separate demo database and `JWT_SECRET` to a random secret of at least 32 bytes. Keep secrets out of the frontend build. Never expose the development server publicly.

On Render, use the platform-provided `PORT`, `RENDER` and `RENDER_EXTERNAL_URL`. Leave `CLIENT_ORIGIN` unset for the default Render URL. For a custom domain or a different host, set it to the exact public HTTPS origin, such as `https://app.example.com`. Use one canonical origin. Production API writes require a matching `Origin` header, which the browser sends automatically.

Only Render uses one trusted proxy hop for IP-based login and registration limits. Before launch, verify that the nearest forwarded address represents the visitor and that the app cannot be reached around the proxy. Check login, refresh and logout over HTTPS. In-memory counters apply to one process and reset on restart.

The public demo blocks new reports, uploads and AI PDF generation. Omit the Gemini key. Set `PUPPETEER_SKIP_DOWNLOAD=true` in the demo host's build environment before backend installation. The public demo does not launch Chrome. Keep the browser available in local development and CI for PDF tests. Before enabling uploads, review [Gemini data terms](https://ai.google.dev/gemini-api/terms), disclosure and retention, then verify sandboxed Chrome and memory use on the target host. Do not disable the Chrome sandbox.

Visitors can explore the role picker, skill matches, resume comparison and roadmap at `/#sample`. The frontend build reads the repository's matching and comparison services to compute results from fictional inputs. Run the build with the full repository checked out. The sample makes no API calls and saves checked tasks per role in the current tab's session storage.

## 🔑 Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used for JWT authentication |
| `GOOGLE_GENAI_API_KEY` | Required for local generation only |
| `CLIENT_ORIGIN` | Development CORS origin or production HTTPS origin override |
| `VITE_API_URL` | Optional local development API origin |

**Note:** Never commit your `.env` files or expose API keys and database credentials publicly.

## 🔄 Application Workflow

1. Register or log in to your account.
2. Upload your resume in PDF format.
3. Enter the job description for your target role.
4. Provide a short self-description.
5. Submit the information for AI-powered analysis.
6. Review the generated analysis and interview preparation report.

## 🎯 Project Objective

The goal of AI Resume Analyzer is to simplify resume evaluation and make interview preparation more personalized by combining document processing, full-stack web development, database management, and generative AI.

## 🚀 Future Enhancements

- Resume scoring and improvement recommendations.
- ATS compatibility analysis.
- Skill gap identification.
- Personalized mock interview questions.
- Interview performance tracking.
- Downloadable PDF analysis reports.

## 👩‍💻 Author

**Khushi Raj**

- GitHub: [@khushiraj-hash](https://github.com/khushiraj-hash)
- LinkedIn: [Khushi Raj](https://linkedin.com/in/khushi-raj-417359328/)

---

⭐ If you find this project interesting, consider giving the repository a star!
