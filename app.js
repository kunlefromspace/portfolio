require('dotenv').config();
const express = require("express");
const path = require('path'); 
const ejs = require("ejs");
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');

const app = express();

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,                   // 5 submissions per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many messages sent — please try again later.' },
});

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

app.get("/", (req, res) => {
    res.render("index"); 
});

app.post("/api/contact", contactLimiter, async (req, res) => {
    const { name, email, message } = req.body || {};
    if (!name || !email || !message) {
      return res.status(400).json({
        error: "Name, email, and message are all required."
      });
    };

    if (typeof email !== 'string' || !EMAIL_RE.test(email)) {
      return res.status(400).json({ 
        error: 'That email address doesn\u2019t look right.' 
      });
    }

    if(String(message).length > 5000) {
      return res.status(400).json({
        error: `Message is too long`
      });
    }

    try{
        await transporter.sendMail({
        from: `"Portfolio Contact" <${process.env.EMAIL_USER}>`,
        to: process.env.TO_EMAIL || process.env.EMAIL_USER,
        replyTo: email,
        subject: `Portfolio contact from ${name}`,
        text: `${message}\n\n\u2014 ${name} (${email})`,
      });
      res.json({ ok: true });
      } catch {
        console.error('Contact form send failed:', err);
        res.status(500).json({ error: 'Something went wrong sending your message. Try again shortly.' });
      }
})


const PORT = process.env.PORT || 3000
app.listen(PORT, () => 
    console.log(`server is running on port ${PORT}`)
);



