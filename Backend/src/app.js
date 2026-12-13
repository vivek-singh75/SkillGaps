const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const AppError = require("./utils/AppError");
const errorMiddleware = require("./middlleware/error.middleware");

const authRoute = require("./routes/auth.route");
const interviewRouter = require("./routes/interview.route");
const resumeRouter = require("./routes/resume.route");
const resetPasswordRouter = require("./routes/resetPassword.route");
const jobsRouter = require("./routes/suggestJob.route");

const app = express();

app.use(express.json());
app.use(cookieParser());

const allowedOrigins = [
  "http://localhost:5173",
  "https://skillgaps-17320.web.app",
  "https://skillgaps-17320.firebaseapp.com",
  "https://vivek-singh75.github.io",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new AppError("Not allowed by CORS", 403));
      }
    },
    credentials: true,
  })
);

app.use("/api/auth", authRoute);
app.use("/api/interviewReport", interviewRouter);
app.use("/api/resume", resumeRouter);
app.use("/api/reset", resetPasswordRouter);
app.use("/api/jobs", jobsRouter);

// Unmatched routes (404)
app.use((req, res, next) => {
  next(new AppError(`Cannot find ${req.originalUrl} on this server`, 404));
});

// Sabse end mein: har route ka error yahin handle hoga
app.use(errorMiddleware);

module.exports = app;