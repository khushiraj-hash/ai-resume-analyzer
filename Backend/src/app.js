
const express = require('express');
const cookieParser = require("cookie-parser");
const cors = require("cors");
const { clientOrigin } = require("./config/environment");

const app = express();

// CORS configuration
app.use(cors({
    origin: clientOrigin,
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

module.exports = app;
