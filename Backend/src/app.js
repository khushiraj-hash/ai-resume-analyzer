
const express = require('express');
const path = require("node:path");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const { readEnvironment } = require("./config/environment");
const { clientOrigin, port, trustProxy } = readEnvironment(process.env);
const handleError = require("./middlewares/error.middleware");

const app = express();
app.set("port", port);
app.set("trust proxy", trustProxy);

// Only the development UI runs on a separate origin.
if (process.env.NODE_ENV === "production") {
    // Check the browser's origin before parsing bodies or changing user data.
    app.use("/api", (req, res, next) => {
        if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
        if (req.get("Origin") !== clientOrigin) {
            return res.status(403).json({ message: "Request origin not allowed." });
        }
        next();
    });
} else {
    app.use(cors({
        origin: clientOrigin,
        exposedHeaders: ["Retry-After"],
        credentials: true
    }));
}

// Middlewares
app.use(express.json());
app.use(cookieParser());

// Require routes
const authRouter = require("./routes/auth.routes");
const interviewRouter = require("./routes/interview.routes");

// Register routes
app.use("/api/auth", authRouter);
app.use("/api/interview", interviewRouter);

const notFound = (req, res) => res.status(404).json({ message: "Route not found." });
app.use("/api", notFound);

if (process.env.NODE_ENV === "production") {
    const dist = path.resolve(__dirname, "../../Frontend/dist");
    app.set("frontendIndex", path.join(dist, "index.html"));
    app.use(express.static(dist, { index: false, redirect: false }));
    // Return the React entry point only for page routes, never missing scripts or APIs.
    app.get(["/", "/login", "/register", "/dashboard", "/interview/:interviewId"], (req, res) => {
        res.sendFile(app.get("frontendIndex"));
    });
}

app.use(notFound);
app.use(handleError);

module.exports = app;
