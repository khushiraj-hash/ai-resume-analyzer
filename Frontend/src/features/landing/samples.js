// Fictional inputs for the same matching engine used by saved reports.
export const samples = [
    {
        role: "Frontend Developer",
        jobDescription: "Build React interfaces with JavaScript, TypeScript, HTML and CSS. Use Git and Jest.",
        previousResume: "Built a React.js dashboard with JS, HTML and CSS.",
        currentResume: "Built a React.js dashboard with JS, HTML and CSS. Migrated forms to TypeScript and reviewed changes in Git.",
        questions: [
            {
                question: "When would you use React context?",
                intention: "Can you choose where shared state belongs?",
                answer: "I use context for values like a theme that many distant components need. For an input used by one form, I keep the state in the form."
            },
            {
                question: "How do you handle a failed API request?",
                intention: "Can someone recover without losing their work?",
                answer: "I keep the form values, explain the failure and offer a safe retry. For a validation error, I highlight the field that needs attention."
            }
        ],
        gaps: ["Keyboard navigation in dialogs", "Component tests for failed requests"],
        plan: ["Build a dialog that returns focus to its trigger.", "Mock a failed request and test the retry button.", "Explain your state choices in a two-minute walkthrough."]
    },
    {
        role: "Backend Developer",
        jobDescription: "Develop REST APIs with Node.js, Express and MongoDB. Use Redis, Docker and Git.",
        previousResume: "Built REST APIs with Node, Express.js and MongoDB. Managed releases with Git.",
        currentResume: "Built REST APIs with Node.js, Express and MongoDB. Cached results in Redis and packaged services with Docker.",
        questions: [
            {
                question: "How would you paginate a report history?",
                intention: "Can you keep results stable when dates tie?",
                answer: "I sort by creation time and then by unique ID. For a growing collection, I use the last pair as a cursor for the next page."
            },
            {
                question: "Tell me about a slow endpoint you improved.",
                intention: "Do you measure the effect of a change?",
                answer: "I traced a slow report list to a collection scan. I added an index matching the owner and sort keys, then compared query plans and response times."
            }
        ],
        gaps: ["Compound database indexes", "API latency measurement"],
        plan: ["Write a query for the latest ten reports.", "Compare the query plan before and after indexing.", "Talk through how you would measure latency under load."]
    },
    {
        role: "Full Stack Developer",
        jobDescription: "Build a React and TypeScript app with Node.js, REST APIs, PostgreSQL, Git, Docker and AWS.",
        previousResume: "Delivered a React app with Node.js and REST APIs. Used Git for code review.",
        currentResume: "Delivered a React app in TypeScript with Node.js and REST APIs. Added Postgres and Docker. Used Git for code review.",
        questions: [
            {
                question: "How would you prevent duplicate submissions?",
                intention: "Can you coordinate browser and server behaviour?",
                answer: "I disable the button during submission and give each operation a unique key. The server reuses the saved result if that operation is retried."
            },
            {
                question: "What happens if a session expires mid-edit?",
                intention: "Can you balance privacy and recovery?",
                answer: "I keep the draft in memory, ask the user to sign in again and verify the same account returned before offering to resume."
            }
        ],
        gaps: ["Retry-safe API design", "End-to-end session tests"],
        plan: ["Sketch the request lifecycle for a new report.", "Test two rapid submits and a delayed response.", "Rehearse a demo with an expired session."]
    }
]
