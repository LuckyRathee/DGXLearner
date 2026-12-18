/** Answers shown on both the home page and /faq, kept in one place so they can't drift apart. */
export const sharedFaq = {
  what: {
    q: "What is DGX Learner?",
    a: "DGX Learner is the online course platform of DGXai. It offers practical courses for the tech industry, starting with AI engineering, for learners in India. Each course is a set of video lessons in a fixed order, with practice quizzes and graded tests where the course includes them, progress tracking, and a one-time price in Indian rupees.",
  },
  oneTime: {
    q: "Is a DGX Learner course a one-time payment or a subscription?",
    a: "A course is a one-time payment. There is no subscription and nothing renews: the price on the course page is the full price for that course, and once you have bought it, your access doesn't expire. Each course is bought separately.",
  },
  access: {
    q: "How long do I have access to a DGX Learner course?",
    a: "Access doesn't expire. Once you have bought or enrolled in a course, it stays in your account with no end date, and you can rewatch it as often as you like. Access only ends if the purchase is refunded, or if it is removed for breaking the terms, such as sharing your account.",
  },
  devices: {
    q: "Which devices can I use DGX Learner on?",
    a: "DGX Learner works in a web browser on phones, tablets and computers, so there is nothing to install. Sign in with the same account on any device and your progress comes with you. Videos play from YouTube inside the lesson page, so you need an internet connection to watch.",
  },
} as const;
