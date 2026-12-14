/**
 * Glossary for /learn/glossary. One entry per term the published course actually covers
 * (taken from its weekly lesson notes in Supabase), with the week that covers it.
 *
 * TODO(owner): review the list and the wording before launch. Add terms here when a new
 * course is published, with that course's slug.
 */
export interface GlossaryTerm {
  /** Anchor on /learn/glossary. */
  id: string;
  term: string;
  definition: string;
  course: { slug: string; title: string; week: number };
}

const roadmap = (week: number) => ({ slug: "ai-engineer-roadmap-6-weeks", title: "AI Engineer Roadmap: 6 Weeks", week });

export const glossary: GlossaryTerm[] = [
  {
    id: "neural-network",
    term: "Neural network",
    definition:
      "A neural network is a model made of layers of simple units that each take a weighted sum of their inputs, add a bias and apply an activation function. Training adjusts the weights so the outputs match the examples.",
    course: roadmap(1),
  },
  {
    id: "activation-function",
    term: "Activation function",
    definition:
      "An activation function, such as ReLU or sigmoid, is the non-linear function applied to a neuron's weighted sum. Without non-linearity, stacking layers would still give a linear model.",
    course: roadmap(1),
  },
  {
    id: "backpropagation",
    term: "Backpropagation",
    definition:
      "Backpropagation computes how much each weight in a neural network contributed to the loss, by applying the chain rule backwards from the output. Those gradients are then used to update the weights.",
    course: roadmap(1),
  },
  {
    id: "gradient-descent",
    term: "Gradient descent",
    definition:
      "Gradient descent trains a model by repeatedly moving its weights a small step in the direction that lowers the loss, using the gradients from backpropagation. The learning rate sets the step size.",
    course: roadmap(1),
  },
  {
    id: "transformer",
    term: "Transformer",
    definition:
      "A Transformer is a neural network architecture built around self-attention, which lets every token in the input look at every other token. It is the architecture behind today's large language models.",
    course: roadmap(1),
  },
  {
    id: "self-attention",
    term: "Self-attention",
    definition:
      "Self-attention is how a Transformer gives each token context: every token makes a query, a key and a value, scores its query against all the keys, and takes a weighted mix of the values.",
    course: roadmap(1),
  },
  {
    id: "embedding",
    term: "Embedding",
    definition:
      "An embedding is a vector of numbers that represents a token, sentence or document, placed so that items with similar meaning are close together. Language models and semantic search both work on embeddings.",
    course: roadmap(1),
  },
  {
    id: "large-language-model",
    term: "Large language model (LLM)",
    definition:
      "A large language model is a Transformer trained on a very large amount of text to predict the next token. Decoder-only models such as GPT generate text one token at a time.",
    course: roadmap(2),
  },
  {
    id: "tokenization",
    term: "Tokenization and BPE",
    definition:
      "Tokenization splits text into tokens, the units a language model reads and writes, each with an ID in a fixed vocabulary. Byte pair encoding (BPE) builds that vocabulary by merging the most frequent pairs of symbols.",
    course: roadmap(2),
  },
  {
    id: "causal-masking",
    term: "Causal masking",
    definition:
      "Causal masking stops each position in a decoder-only Transformer from attending to the tokens after it. That keeps next-token prediction honest during training, because the model can't see the answer.",
    course: roadmap(2),
  },
  {
    id: "next-token-prediction",
    term: "Next-token prediction",
    definition:
      "Next-token prediction is how GPT-style models are trained: given the tokens so far, the model gives a probability to every possible next token, and cross-entropy loss scores how well it did.",
    course: roadmap(2),
  },
  {
    id: "temperature",
    term: "Temperature, top-k and top-p",
    definition:
      "Temperature rescales a model's next-token probabilities before sampling: lower values give more predictable text, higher values more varied text. Top-k and top-p sampling limit the choice to the most likely tokens.",
    course: roadmap(2),
  },
  {
    id: "context-window",
    term: "Context window",
    definition:
      "The context window is the most tokens a language model can handle at once, counting both the prompt and the generated text. Longer contexts cost more compute and memory.",
    course: roadmap(2),
  },
  {
    id: "kv-cache",
    term: "KV cache",
    definition:
      "The KV cache keeps the attention keys and values of tokens already processed, so each new token doesn't recompute them. It makes generation faster but uses memory that grows with the context.",
    course: roadmap(2),
  },
  {
    id: "rag",
    term: "Retrieval-augmented generation (RAG)",
    definition:
      "RAG answers a question by first retrieving relevant passages from your own documents, then giving them to a language model as context. Answers can cite their sources and use information the model wasn't trained on.",
    course: roadmap(3),
  },
  {
    id: "chunking",
    term: "Chunking",
    definition:
      "Chunking splits documents into smaller passages before they are embedded and indexed. Chunk size and overlap trade precise matches against keeping enough surrounding context.",
    course: roadmap(3),
  },
  {
    id: "vector-database",
    term: "Vector database",
    definition:
      "A vector database stores embeddings and quickly finds the ones closest to a query's embedding, which is how semantic search works. Most also store metadata so results can be filtered, for example by source.",
    course: roadmap(3),
  },
  {
    id: "retriever",
    term: "Retriever",
    definition:
      "A retriever is the part of a RAG system that returns the most relevant passages for a query. It may search a vector database, a keyword index or both, and can add filtering or reranking.",
    course: roadmap(3),
  },
  {
    id: "grounding",
    term: "Grounding and hallucination",
    definition:
      "Grounding means a model answers only from the evidence it is given, cites it, and says it doesn't know when the evidence is weak. A hallucination is a confident answer that the facts or sources don't support.",
    course: roadmap(3),
  },
  {
    id: "tool-calling",
    term: "Tool calling",
    definition:
      "Tool calling, or function calling, lets a language model ask your code to run a function, such as a search, by returning the function's name and arguments as structured output. Your code runs it and returns the result.",
    course: roadmap(3),
  },
  {
    id: "reranking",
    term: "Reranking",
    definition:
      "Reranking reorders the passages a retriever returns with a more precise model that scores each passage against the query. It improves which passages reach the language model.",
    course: roadmap(4),
  },
  {
    id: "hybrid-search",
    term: "Hybrid search",
    definition:
      "Hybrid search combines keyword search, such as BM25, with semantic vector search and merges the results. It catches exact terms that embeddings miss and meanings that keywords miss.",
    course: roadmap(4),
  },
  {
    id: "query-rewriting",
    term: "Query rewriting",
    definition:
      "Query rewriting uses a model to rephrase a question, expand it or split it into several queries before retrieval. It helps when the question is vague or worded differently from the documents.",
    course: roadmap(4),
  },
  {
    id: "agentic-rag",
    term: "Agentic RAG",
    definition:
      "Agentic RAG puts retrieval inside a decision loop: the system checks whether what it retrieved is relevant, then answers, rewrites the query or searches again. Corrective RAG and self-RAG are versions of this idea.",
    course: roadmap(4),
  },
  {
    id: "golden-dataset",
    term: "Golden dataset (RAG evaluation)",
    definition:
      "A golden dataset is a fixed set of questions with known good answers or sources, used to measure a RAG system before and after each change, for example by retrieval precision, recall and answer quality.",
    course: roadmap(4),
  },
  {
    id: "llm-as-a-judge",
    term: "LLM-as-a-judge",
    definition:
      "LLM-as-a-judge means using a language model to grade another model's answers. It is quick and scales well, but it can be biased or inconsistent, so it shouldn't be your only evaluation.",
    course: roadmap(4),
  },
  {
    id: "ai-agent",
    term: "AI agent",
    definition:
      "An AI agent is a system in which a language model works towards a goal in a loop: plan a step, call a tool, read the result, decide what to do next. Unlike a fixed chain, the steps are chosen at run time.",
    course: roadmap(5),
  },
  {
    id: "langgraph",
    term: "LangGraph",
    definition:
      "LangGraph is a library from the LangChain team for building stateful agent workflows as graphs. Nodes do the work, edges decide what runs next, and checkpoints save state so a run can pause, for example for human approval.",
    course: roadmap(5),
  },
  {
    id: "multi-agent-system",
    term: "Multi-agent system",
    definition:
      "A multi-agent system splits a task between several specialised agents, such as a planner, a researcher and a critic, usually coordinated by a supervisor. It can handle harder tasks but adds latency and cost.",
    course: roadmap(5),
  },
  {
    id: "mcp",
    term: "Model Context Protocol (MCP)",
    definition:
      "The Model Context Protocol is an open standard for connecting AI applications to tools and data. An MCP server exposes tools and resources, and any MCP client can discover and use them.",
    course: roadmap(6),
  },
  {
    id: "context-engineering",
    term: "Context engineering",
    definition:
      "Context engineering is deciding what goes into a model's context window and when: instructions, retrieved documents, tool results and memory, summarised or compressed so the most useful information fits.",
    course: roadmap(6),
  },
  {
    id: "prompt-injection",
    term: "Prompt injection",
    definition:
      "Prompt injection is an attack in which text the model reads, such as a web page or document, contains instructions that try to override the system's own. Defences include limiting tool permissions and validating outputs.",
    course: roadmap(6),
  },
  {
    id: "guardrails",
    term: "Guardrails",
    definition:
      "Guardrails are the checks around a model: validating what goes in, limiting which tools it may use, and checking what comes out before it reaches a user or triggers an action.",
    course: roadmap(6),
  },
];

export function termsForCourse(slug: string): GlossaryTerm[] {
  return glossary.filter((t) => t.course.slug === slug);
}
