-- Starter blog posts, added as drafts to review and publish in /admin/blog.
-- Safe to run again: a post whose URL already exists is left alone.
-- Hosted project: npx supabase db push --remote --include-seed

insert into public.posts (slug, title, excerpt, topic, body, takeaways, faqs, course_id) values
(
  'how-to-choose-a-tech-career',
  'How to choose your first tech career path',
  'Web, data, cloud, security, AI or design? What each kind of tech work is like day to day, and a two-week way to find your fit.',
  'Careers',
$md$Most people pick a tech career by reading about salaries. A better way is to ask what you would be doing on an ordinary Tuesday, then try a small piece of it.

## What is each path like day to day?

| Path | You spend your day | Good fit if you like |
| --- | --- | --- |
| Web and mobile development | Building screens and the code behind them | Seeing your work quickly |
| Data | Cleaning data, finding patterns, explaining them | Questions and evidence |
| AI engineering | Connecting AI models to real products and testing the answers | Experiments with no single right answer |
| Cloud and DevOps | Keeping systems running and releases smooth | Order, automation and calm under pressure |
| Cybersecurity | Finding weak points and closing them | Puzzles and careful detail |
| Design | Working out what people need and how it should look and feel | People as much as screens |
| Testing and quality | Finding what breaks before users do | Being thorough |

None of these is the "best" one. People do well in all of them, and moving between them later is common.

## How do you find your fit in two weeks?

1. Pick the two paths that sound most interesting.
2. Give each one week. Do one free beginner tutorial, then build something tiny without following along.
3. Each evening, write one line: did the time go fast or slow?

The second half of step 2 matters most. Tutorials feel easy in every field. Building alone shows you what the work is really like.

## What should you learn first, whichever path you choose?

- **Basic programming.** Even designers and testers work better when they can read a little code.
- **Git.** It is how teams share work, and it gives you a public record of yours.
- **Clear writing.** You will explain problems and decisions every day.
- **Searching well.** Knowing how to find and check an answer beats remembering it.

## Do you need a computer science degree?

Some employers ask for one, and many don't. Without one, your projects have to do the talking, so make them easy to open and explain what each one does in plain words. With one, you still need projects, because a degree alone looks like every other degree.

## Common mistakes

- Changing path every time a new tool is in the news
- Collecting certificates without building anything
- Waiting until you feel ready before showing your work

Choose one path for three months. You will learn more from finishing something small than from comparing options for a year.$md$,
  array[
    'Choose by what the daily work is like, not only by salary.',
    'Try two paths for a week each, and build something without a tutorial.',
    'Programming basics, Git and clear writing help on every path.'
  ],
  $js$[
    {"q": "Which tech career is easiest to start?", "a": "There is no single easiest one. Web development is a common first step because you can see results quickly and the tools are free. The easier path is usually the one you enjoy enough to keep practising."},
    {"q": "Can I move into tech from another field?", "a": "Yes. Knowledge from your current field is useful: someone from finance or healthcare already understands problems that tech teams there are trying to solve. Start with a small project from the field you know."},
    {"q": "Am I too old to start a career in tech?", "a": "No age limit applies to learning these skills. Employers look for people who can do the work, and earlier experience of teamwork, deadlines and customers counts in your favour."}
  ]$js$::jsonb,
  null
),
(
  'how-to-become-an-ai-engineer',
  'How to become an AI engineer: what to learn, in order',
  'What an AI engineer does, which skills to learn first, and a week-by-week order that ends with a project you can show.',
  'Getting started',
$md$An AI engineer builds software on top of AI models. Most of the job is not training models from scratch. It is choosing a model, giving it the right information, connecting it to tools, and checking that the answers are good enough to use.

That is good news if you can already write code, because most of what you know still applies.

## What does an AI engineer do?

A typical week can include:

- Building a feature that calls a [large language model](/learn/glossary#large-language-model) through an API
- Connecting that model to private documents, so it answers from facts and not from memory
- Writing tests that measure answer quality
- Finding out why an answer was wrong, slow or expensive, and fixing it

A machine learning engineer spends more time training and serving models. A data scientist spends more time analysing data. The roles overlap, and small teams often mix them.

## What should you learn first?

Learn the ideas in the order they depend on each other. Jumping straight to agents is tempting, but agents are hard to debug when you don't know what the model underneath is doing.

| Step | Learn | Build |
| --- | --- | --- |
| 1 | Python for AI, neural networks, Transformers | A tiny neural network |
| 2 | How language models read and write text | A study of a small GPT |
| 3 | Retrieval-augmented generation (RAG) | An assistant that cites its sources |
| 4 | Better retrieval, and how to measure it | Tests for that assistant |
| 5 | Agents and tool calling | A research agent |
| 6 | MCP, guardrails and evaluation | One project that joins it all |

## How much maths do you need?

Less than most people fear. To use models well, you need to be comfortable with vectors, know that training means lowering an error step by step, and read a chart of results without fooling yourself. You can learn the rest when a project needs it.

## What should be in your portfolio?

Two or three finished projects say more than ten half-built ones. For each project, write down:

1. The problem it solves, in one sentence
2. How you measured whether it works
3. What failed, and what you changed

The second point is the one most beginners skip. Showing that you tested your own work sets you apart.

## Common mistakes

- Watching videos for weeks without writing code
- Copying a demo and stopping when it runs once
- Switching tools every few days
- Never testing with questions the demo wasn't made for

Pick one path, keep the order, and build something small every week.$md$,
  array[
    'AI engineers build products on top of existing models. They rarely train one from scratch.',
    'If you can already code, start with how language models work, then RAG, then agents.',
    'Two or three finished projects with tests are worth more than many demos.'
  ],
  $js$[
    {"q": "Do I need a degree to become an AI engineer?", "a": "Not always. Some employers ask for one, but projects that show you can build and test a working AI feature are strong evidence of skill with or without a degree."},
    {"q": "Which programming language should I learn for AI engineering?", "a": "Start with Python. Most AI libraries, examples and courses use it. JavaScript or TypeScript is useful later if you want to build web apps around your models."},
    {"q": "How long does it take to learn AI engineering?", "a": "If you can already code and study 10 to 14 hours a week, six weeks is enough to cover the main ideas and build a first full project. Becoming confident takes longer and comes from building more."}
  ]$js$::jsonb,
  (select id from public.courses where slug = 'ai-engineer-roadmap-6-weeks')
),
(
  'what-is-rag',
  'What is RAG? How AI answers from your own documents',
  'RAG lets a language model look things up before it answers. How it works, step by step, where it goes wrong, and when to use it.',
  'RAG',
$md$RAG stands for retrieval-augmented generation. Before a language model answers, the system finds relevant text in your documents and gives it to the model along with the question. The model then answers from that text.

Think of an open-book exam. The student is the same, but now they can check the book.

## Why not just ask the model?

A language model only knows what was in its training data. It has not seen your company's policies, last week's report or your product manual. Asked about them, it may guess, and a guess can sound just as sure as a fact.

RAG helps in three ways:

- **Private information:** answers can use documents the model was never trained on
- **Fresh information:** update a document and the next answer can use it
- **Sources:** each answer can point to the passage it came from

## How does RAG work?

There are two stages. The first happens once, ahead of time:

1. Split your documents into short passages. This is called [chunking](/learn/glossary#chunking).
2. Turn each passage into an [embedding](/learn/glossary#embedding), a list of numbers that captures its meaning.
3. Store them in a [vector database](/learn/glossary#vector-database).

The second happens for every question:

1. Turn the question into an embedding in the same way.
2. Find the passages closest to it in meaning.
3. Give the model the question and those passages, and tell it to answer only from them.

The instruction in the last step can be as simple as this:

```
Answer the question using only the sources below.
If the sources don't contain the answer, say you don't know.
Give the source number after each fact.
```

## Where does RAG go wrong?

Most bad answers start with bad retrieval. If the right passage never reaches the model, no prompt can fix the answer. Check these in order:

- **Chunks too big or too small.** Big chunks bury the answer. Small ones lose the context around it.
- **The right passage isn't found.** Searching by keyword as well as meaning, called [hybrid search](/learn/glossary#hybrid-search), often helps with names and codes.
- **The right passage is found but ranked low.** A [reranking](/learn/glossary#reranking) step can move it up.
- **The model ignores the sources.** Make the instruction stricter, and check answers against the passages.

## RAG or fine-tuning?

| You want to | Use |
| --- | --- |
| Answer from documents that change | RAG |
| Show where an answer came from | RAG |
| Change the model's style or output format | Fine-tuning |
| Do both | RAG first, then fine-tune if you still need to |

Start with RAG. It is quicker to build, easier to correct and simpler to check.

## How do you know it works?

Write down 20 to 50 real questions with the answers you expect. Run them after every change, and look at two things separately: did the system find the right passage, and did the model use it correctly? This small set will save you more time than any new tool.$md$,
  array[
    'RAG finds relevant passages in your documents and gives them to the model before it answers.',
    'Use it when answers depend on private or changing information, or need sources.',
    'Most RAG failures are retrieval failures, so test retrieval and answers separately.'
  ],
  $js$[
    {"q": "Does RAG stop a language model from making things up?", "a": "It reduces the problem but doesn't remove it. The model can still misread a passage or ignore it. Asking for sources, allowing the model to say it doesn't know, and testing with real questions all help."},
    {"q": "Do I need a vector database to use RAG?", "a": "Not for a small project. A few hundred passages can be searched in memory. A vector database becomes useful when you have many documents, need filters, or have many people searching at once."},
    {"q": "Is RAG the same as training a model on my data?", "a": "No. RAG doesn't change the model. It gives the model extra text at the moment of each question. Training or fine-tuning changes the model itself."}
  ]$js$::jsonb,
  (select id from public.courses where slug = 'ai-engineer-roadmap-6-weeks')
),
(
  'ai-agents-and-mcp-explained',
  'AI agents and MCP, explained with one example',
  'What makes an AI agent different from a chatbot, what MCP adds, and how to decide whether your project needs either.',
  'AI agents',
$md$A chatbot answers. An agent acts. An [AI agent](/learn/glossary#ai-agent) is a language model that can choose and use tools, look at the result, and decide what to do next until the task is done.

## One example

You ask: "Find our three cheapest flights to Pune next Friday and put them in a table."

A plain chatbot can only describe how you might do that. An agent could:

1. Call a flight search tool with the city and date
2. See that the results aren't sorted, and sort them by price
3. Keep the first three
4. Write the table

Nobody wrote those four steps in advance. The model picked each one after seeing the result of the one before.

## What is tool calling?

[Tool calling](/learn/glossary#tool-calling) is what makes this possible. You describe the tools the model may use: their names, what they do and what inputs they need. The model replies with a request such as "call `search_flights` with these values".

The model never runs anything itself. Your code receives the request, decides whether to allow it, runs it and sends back the result. That gives you one clear place to add limits.

## What is MCP?

MCP, the Model Context Protocol, is an open standard for connecting AI apps to tools and data. Anthropic introduced it in November 2024.

Without a standard, every app needs its own code for every tool. With MCP, a tool is wrapped once as an MCP server, and any app that supports MCP can use it. People often compare it to USB: one shape of plug for many devices.

MCP doesn't make a model smarter. It makes tools easier to connect and reuse.

## Do you need an agent?

Often, no. Use the simplest thing that works:

| Your task | Good starting point |
| --- | --- |
| One question, one answer | A single model call |
| Answers from your documents | RAG |
| Fixed steps in a known order | Ordinary code that calls a model at some steps |
| Steps that depend on what is found along the way | An agent |

Agents cost more, take longer and are harder to test, because the path changes each time. They are worth it when you can't write the steps down in advance.

## How do you keep an agent safe?

- Give it only the tools it needs
- Ask a person before anything that sends, pays or deletes
- Limit the number of steps
- Record every tool call, so you can see what happened
- Treat text from web pages and documents as information, not orders. Hidden instructions in that text are called [prompt injection](/learn/glossary#prompt-injection).

Start with one tool and one task. Add the next tool only when the first works every time.$md$,
  array[
    'An agent is a language model that chooses tools, reads the results and decides the next step.',
    'MCP is an open standard for connecting AI apps to tools. It makes tools reusable, not models smarter.',
    'Use an agent only when you can''t write the steps down in advance.'
  ],
  $js$[
    {"q": "Is ChatGPT an AI agent?", "a": "It depends on how it is used. Answering from the conversation alone is a chatbot. When it searches the web, runs code or uses other tools and decides its next step from the results, it is working as an agent."},
    {"q": "Do I need MCP to build an agent?", "a": "No. You can connect tools directly with your model provider's tool calling. MCP helps when you want to use the same tools in several apps, or use tools that other people have already built."},
    {"q": "What should I learn before building agents?", "a": "Learn how language models work, how to write clear prompts and how to build and test a RAG system. Agents combine all three, so problems are much easier to find when you know each part."}
  ]$js$::jsonb,
  (select id from public.courses where slug = 'ai-engineer-6-weeks-gen-z')
)
on conflict (slug) do nothing;
