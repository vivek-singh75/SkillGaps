const express = require("express");

const jobsRouter = express.Router();

const authMiddlewares = require("../middlleware/auth.middleware");
const jobSuggestControllers = require("../controller/suggestJob.controller");


jobsRouter.get("/job/:reportId" ,authMiddlewares.authUser ,   jobSuggestControllers.jobSuggestion);


module.exports = jobsRouter