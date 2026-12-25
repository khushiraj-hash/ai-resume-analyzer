
const express = require('express');
const cookieParser = require("cookie-parser");
const cors = require("cors");
const { readEnvironment } = require("./config/environment");
const { clientOrigin, port } = readEnvironment(process.env);
const handleError = require("./middlewares/error.middleware");

const app = express();
app.set("port", port);

// CORS configuration
app.use(cors({
    origin: clientOrigin,
    exposedHeaders: ["Retry-After"],
    credentials: true
}));

// Middlewares
app.use(express.json());
app.use(cookieParser());

// Require routes
const authRouter = require("./routes/auth.routes");
const interviewRouter = require("./routes/interview.routes");

// Register routes
app.use("/api/auth", authRouter);
app.use("/api/interview", interviewRouter);

app.use((req, res) => res.status(404).json({ message: "Route not found." }));
app.use(handleError);

module.exports = app;
