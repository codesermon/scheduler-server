import dotenv from "dotenv";
dotenv.config();
import express, { Request, Response } from "express";
import http from "http";
import cors from "cors";
import morgan from "morgan";
import session from "express-session";
import passport from "./passport";
import { ensureLoggedIn } from "connect-ensure-login";
import { serverAdapter } from "./scheduler/queue";
import authRoute from "./routes/auth";
import scheduleRoute from "./routes/schedule";
import subscribeRoute from "./routes/subscribe";
import logger from "./logger";
import "./bree"
import "./scheduler"

const isProduction = process.env.NODE_ENV === "production";

const app = express();

app.use(
  cors({
    origin: ["http://localhost:3000"],
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(morgan(isProduction ? "combined" : "dev"));

// Configure view engine to render EJS templates.
app.set("views", __dirname + "/views");
app.set("view engine", "ejs");
app.set("trust proxy", 1); // trust first proxy
//  setup session
app.use(
  session({
    secret: String(process.env.AUTH_SECRET),
    resave: false,
    saveUninitialized: true,
    cookie: { secure: isProduction },
  })
);
// Initialize Passport and restore authentication state, if any, from the session.
app.use(passport.initialize({}));
app.use(passport.session());
app.get("/login", (req, res) => {
  res.render("login", { invalid: req.query.invalid === "true" });
});

app.post(
  "/login",
  passport.authenticate("local", {
    successRedirect: process.env.QUEUE_PATH,
    failureRedirect: "/login?invalid=true",
  })
);
app.get("/logout", (req, res, next) => {
  req.logout(function (err) {
    if (err) {
      return next(err);
    }
    req.session.destroy(() => {
      res.redirect("/login"); // Redirect after logout
    });
  });
});

// ensure a user is logged in before accessing the queues dashboard
app.use(
    String(process.env.QUEUE_PATH),
    ensureLoggedIn({ redirectTo: "/login" }),
    serverAdapter.getRouter()
  );

const PORT = parseInt(process.env.PORT ?? "5001", 10);

app.get(["/", "/api/"], (req: Request, res: Response) => {
  res.send("Welcome our Job Schedluer API!");
});


app.use("/api/auth/", authRoute)

app.use("/api/schedules/", scheduleRoute);

app.use("/api/subscribe/", subscribeRoute)

const server = http.createServer(app);

server.listen(PORT, () => {
  console.log(`listening on at http://localhost:${PORT}`);
});

// catch exceptions
process.on("uncaughtException", function (err) {
    // Handle the error safely
    logger.error(err, "Uncaught exception");
  });
  
  process.on("unhandledRejection", (reason, promise) => {
    // Handle the error safely
    logger.error({ promise, reason }, "Unhandled Rejection at: Promise");
  });