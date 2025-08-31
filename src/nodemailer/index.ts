import nodemailer from "nodemailer"
import SMTPTransport from "nodemailer/lib/smtp-transport";
import logger from "../logger";

const isProduction = process.env.NODE_ENV === "production"

export const transporter = nodemailer.createTransport({
    host: String(process.env.EMAIL_HOST),
    port: isProduction ? 465 :  587,
    secure: isProduction ? true : false,
    pool: isProduction ? true: false,
    maxMessages: Infinity, // Allow an unlimited number of messages per connection
    maxConnections: 5, 
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
    },
    tls: {
        // do not fail on invalid certs
        rejectUnauthorized: false,
    },

} as SMTPTransport.Options);

transporter.verify().then(() => {
    logger.info("Email Transporter connected successfully")
}).catch((err) => {
    logger.error("Email Transporter failed to connect", err?.message);
})