import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendCodeEmail(
  to: string,
  code: string,
  purpose: "SIGNUP" | "RESET"
) {
  const action = purpose === "SIGNUP" ? "verify your email" : "reset your password";

  await transporter.sendMail({
    from: `"Cognify" <${process.env.SMTP_USER}>`,
    to,
    subject: `${code} is your Cognify code`,
    text: `Use this code to ${action}: ${code}\n\nIt expires in 10 minutes. If you did not ask for it, you can ignore this email.`,
  });
}